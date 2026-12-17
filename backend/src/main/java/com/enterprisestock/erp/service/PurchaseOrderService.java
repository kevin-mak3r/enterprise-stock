package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.*;
import com.enterprisestock.erp.model.entity.*;
import com.enterprisestock.erp.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PurchaseOrderService {

    private final PurchaseOrderRepository poRepository;
    private final SupplierRepository supplierRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;
    private final GoodsReceiptRepository goodsReceiptRepository;
    private final InventoryMovementService movementService;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public PageResponse<PurchaseOrderDto> findAll(OrderStatus status, Pageable pageable) {
        Page<PurchaseOrder> page = status != null
                ? poRepository.findByStatus(status, pageable)
                : poRepository.findAll(pageable);
        return PageResponse.of(page.map(this::toDto));
    }

    @Transactional(readOnly = true)
    public PurchaseOrderDto findById(Long id) {
        PurchaseOrder po = poRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Orden de Compra", "id", id));
        return toDto(po);
    }

    @Transactional
    public PurchaseOrderDto create(PurchaseOrderRequest request) {
        Supplier supplier = supplierRepository.findById(request.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor", "id", request.getSupplierId()));

        Warehouse warehouse = warehouseRepository.findById(request.getTargetWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Almacén", "id", request.getTargetWarehouseId()));

        User currentUser = authService.getCurrentUser();
        String poNumber = generatePoNumber();

        BigDecimal subtotal = BigDecimal.ZERO;

        PurchaseOrder po = PurchaseOrder.builder()
                .poNumber(poNumber)
                .supplier(supplier)
                .targetWarehouse(warehouse)
                .orderDate(LocalDate.now())
                .expectedDate(request.getExpectedDate())
                .status(OrderStatus.PENDING)
                .createdBy(currentUser)
                .notes(request.getNotes())
                .build();

        for (PurchaseOrderRequest.PoItemRequest itemReq : request.getItems()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto", "id", itemReq.getProductId()));

            BigDecimal lineTotal = itemReq.getQuantity().multiply(itemReq.getUnitPrice()).setScale(4, RoundingMode.HALF_UP);
            subtotal = subtotal.add(lineTotal);

            PurchaseOrderItem item = PurchaseOrderItem.builder()
                    .product(product)
                    .quantityOrdered(itemReq.getQuantity())
                    .quantityReceived(BigDecimal.ZERO)
                    .unitPrice(itemReq.getUnitPrice())
                    .lineTotal(lineTotal)
                    .build();

            po.addItem(item);
        }

        BigDecimal taxAmount = subtotal.multiply(BigDecimal.valueOf(0.18)).setScale(4, RoundingMode.HALF_UP);
        BigDecimal totalAmount = subtotal.add(taxAmount);

        po.setSubtotal(subtotal);
        po.setTaxAmount(taxAmount);
        po.setTotalAmount(totalAmount);

        PurchaseOrder savedPo = poRepository.save(po);
        return toDto(savedPo);
    }

    @Transactional
    public PurchaseOrderDto approve(Long poId) {
        PurchaseOrder po = poRepository.findLockedByPoId(poId)
                .orElseThrow(() -> new ResourceNotFoundException("Orden de Compra", "id", poId));

        if (po.getStatus() != OrderStatus.PENDING) {
            throw new BusinessException("INVALID_STATUS", "Solo se pueden aprobar órdenes en estado PENDIENTE");
        }

        po.setStatus(OrderStatus.APPROVED);
        return toDto(poRepository.save(po));
    }

    /**
     * Recepción de Mercancía vinculada a Orden de Compra:
     * Incrementa el inventario atómicamente, recalcula el costo ponderado
     * y genera el comprobante de recepción (GoodsReceipt).
     */
    @Transactional
    public PurchaseOrderDto receiveGoods(Long poId, ReceivePoRequest request) {
        PurchaseOrder po = poRepository.findLockedByPoId(poId)
                .orElseThrow(() -> new ResourceNotFoundException("Orden de Compra", "id", poId));

        if (po.getStatus() != OrderStatus.APPROVED && po.getStatus() != OrderStatus.PARTIALLY_RECEIVED) {
            throw new BusinessException("INVALID_STATUS", "La orden de compra no se encuentra aprobada para recepción");
        }

        User currentUser = authService.getCurrentUser();
        String receiptNumber = "REC-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd")) + "-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase();

        GoodsReceipt receipt = GoodsReceipt.builder()
                .receiptNumber(receiptNumber)
                .purchaseOrder(po)
                .warehouse(po.getTargetWarehouse())
                .receiptDate(LocalDateTime.now())
                .receivedBy(currentUser)
                .notes(request.getNotes())
                .build();

        for (ReceivePoRequest.ReceiveItemRequest recItem : request.getItems()) {
            PurchaseOrderItem poItem = po.getItems().stream()
                    .filter(i -> i.getPoItemId().equals(recItem.getPoItemId()))
                    .findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("Item de Orden", "id", recItem.getPoItemId()));

            BigDecimal pendingQty = poItem.getQuantityOrdered().subtract(poItem.getQuantityReceived());
            if (recItem.getQuantityReceived().compareTo(pendingQty) > 0) {
                throw new BusinessException("QTY_EXCEEDED", String.format(
                        "La cantidad recibida (%s) excede la cantidad pendiente por recibir (%s) para el producto %s",
                        recItem.getQuantityReceived(), pendingQty, poItem.getProduct().getSku()
                ));
            }

            // Actualizar cantidad recibida en el item
            poItem.setQuantityReceived(poItem.getQuantityReceived().add(recItem.getQuantityReceived()));

            // Ejecutar movimiento transaccional de entrada por compra en almacén destino
            InventoryMovementRequest movReq = InventoryMovementRequest.builder()
                    .productId(poItem.getProduct().getProductId())
                    .warehouseId(po.getTargetWarehouse().getWarehouseId())
                    .movementType(MovementType.IN_PURCHASE)
                    .quantity(recItem.getQuantityReceived())
                    .unitCost(poItem.getUnitPrice())
                    .referenceType("PURCHASE_ORDER")
                    .referenceId(po.getPoNumber())
                    .notes("Recepción de OC #" + po.getPoNumber() + " - " + receiptNumber)
                    .build();
            movementService.processMovementWithUser(movReq, currentUser);

            // Agregar item al comprobante de recepción
            BigDecimal lineTotal = recItem.getQuantityReceived().multiply(poItem.getUnitPrice()).setScale(4, RoundingMode.HALF_UP);
            GoodsReceiptItem grItem = GoodsReceiptItem.builder()
                    .poItem(poItem)
                    .product(poItem.getProduct())
                    .quantityReceived(recItem.getQuantityReceived())
                    .unitCost(poItem.getUnitPrice())
                    .lineTotal(lineTotal)
                    .build();
            receipt.addItem(grItem);
        }

        goodsReceiptRepository.save(receipt);

        // Actualizar estado general de la Orden de Compra
        boolean allFullyReceived = po.getItems().stream()
                .allMatch(i -> i.getQuantityReceived().compareTo(i.getQuantityOrdered()) >= 0);

        if (allFullyReceived) {
            po.setStatus(OrderStatus.RECEIVED);
        } else {
            po.setStatus(OrderStatus.PARTIALLY_RECEIVED);
        }

        log.info("Recepción {} registrada para OC {}. Estado resultante: {}", receiptNumber, po.getPoNumber(), po.getStatus());
        return toDto(poRepository.save(po));
    }

    private String generatePoNumber() {
        String dateStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String shortId = UUID.randomUUID().toString().substring(0, 5).toUpperCase();
        return String.format("PO-%s-%s", dateStr, shortId);
    }

    public PurchaseOrderDto toDto(PurchaseOrder po) {
        List<PurchaseOrderDto.PoItemDto> itemDtos = po.getItems().stream()
                .map(item -> PurchaseOrderDto.PoItemDto.builder()
                        .poItemId(item.getPoItemId())
                        .productId(item.getProduct().getProductId())
                        .productSku(item.getProduct().getSku())
                        .productName(item.getProduct().getName())
                        .quantityOrdered(item.getQuantityOrdered())
                        .quantityReceived(item.getQuantityReceived())
                        .unitPrice(item.getUnitPrice())
                        .lineTotal(item.getLineTotal())
                        .build())
                .collect(Collectors.toList());

        return PurchaseOrderDto.builder()
                .poId(po.getPoId())
                .poNumber(po.getPoNumber())
                .supplierId(po.getSupplier().getSupplierId())
                .supplierName(po.getSupplier().getCompanyName())
                .targetWarehouseId(po.getTargetWarehouse().getWarehouseId())
                .targetWarehouseName(po.getTargetWarehouse().getName())
                .orderDate(po.getOrderDate())
                .expectedDate(po.getExpectedDate())
                .status(po.getStatus())
                .subtotal(po.getSubtotal())
                .taxAmount(po.getTaxAmount())
                .totalAmount(po.getTotalAmount())
                .createdByUsername(po.getCreatedBy() != null ? po.getCreatedBy().getUsername() : "")
                .notes(po.getNotes())
                .createdAt(po.getCreatedAt())
                .items(itemDtos)
                .build();
    }
}
