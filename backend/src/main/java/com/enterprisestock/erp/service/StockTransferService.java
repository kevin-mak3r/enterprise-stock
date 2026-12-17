package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.InventoryMovementRequest;
import com.enterprisestock.erp.model.dto.PageResponse;
import com.enterprisestock.erp.model.dto.StockTransferDto;
import com.enterprisestock.erp.model.dto.StockTransferRequest;
import com.enterprisestock.erp.model.entity.*;
import com.enterprisestock.erp.repository.ProductRepository;
import com.enterprisestock.erp.repository.StockTransferRepository;
import com.enterprisestock.erp.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class StockTransferService {

    private final StockTransferRepository transferRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductRepository productRepository;
    private final InventoryMovementService movementService;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public PageResponse<StockTransferDto> findAll(TransferStatus status, Pageable pageable) {
        Page<StockTransfer> page = status != null
                ? transferRepository.findByStatus(status, pageable)
                : transferRepository.findAll(pageable);
        return PageResponse.of(page.map(this::toDto));
    }

    @Transactional(readOnly = true)
    public StockTransferDto findById(Long id) {
        StockTransfer transfer = transferRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transferencia", "id", id));
        return toDto(transfer);
    }

    @Transactional
    public StockTransferDto create(StockTransferRequest request) {
        if (request.getSourceWarehouseId().equals(request.getDestinationWarehouseId())) {
            throw new BusinessException("INVALID_TRANSFER", "El almacén de origen y destino no pueden ser el mismo");
        }

        Warehouse source = warehouseRepository.findById(request.getSourceWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Almacén Origen", "id", request.getSourceWarehouseId()));

        Warehouse dest = warehouseRepository.findById(request.getDestinationWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Almacén Destino", "id", request.getDestinationWarehouseId()));

        User currentUser = authService.getCurrentUser();
        String transferNumber = generateTransferNumber();

        StockTransfer transfer = StockTransfer.builder()
                .transferNumber(transferNumber)
                .sourceWarehouse(source)
                .destinationWarehouse(dest)
                .status(TransferStatus.PENDING)
                .requestedBy(currentUser)
                .transferDate(LocalDateTime.now())
                .notes(request.getNotes())
                .build();

        for (StockTransferRequest.TransferItemRequest itemReq : request.getItems()) {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto", "id", itemReq.getProductId()));

            StockTransferItem item = StockTransferItem.builder()
                    .product(product)
                    .quantityRequested(itemReq.getQuantity())
                    .quantitySent(itemReq.getQuantity())
                    .quantityReceived(itemReq.getQuantity())
                    .build();

            transfer.addItem(item);
        }

        StockTransfer saved = transferRepository.save(transfer);
        return toDto(saved);
    }

    /**
     * Ejecución atómica de la transferencia:
     * Debita el almacén origen (TRANSFER_OUT) y acredita el almacén destino (TRANSFER_IN).
     */
    @Transactional
    public StockTransferDto completeTransfer(Long transferId) {
        StockTransfer transfer = transferRepository.findLockedByTransferId(transferId)
                .orElseThrow(() -> new ResourceNotFoundException("Transferencia", "id", transferId));

        if (transfer.getStatus() == TransferStatus.COMPLETED) {
            throw new BusinessException("ALREADY_COMPLETED", "La transferencia ya fue completada anteriormente");
        }
        if (transfer.getStatus() == TransferStatus.CANCELLED) {
            throw new BusinessException("CANCELLED_TRANSFER", "No se puede completar una transferencia cancelada");
        }

        User currentUser = authService.getCurrentUser();

        for (StockTransferItem item : transfer.getItems()) {
            // 1. Salida de almacén origen
            InventoryMovementRequest outRequest = InventoryMovementRequest.builder()
                    .productId(item.getProduct().getProductId())
                    .warehouseId(transfer.getSourceWarehouse().getWarehouseId())
                    .movementType(MovementType.TRANSFER_OUT)
                    .quantity(item.getQuantityRequested())
                    .referenceType("STOCK_TRANSFER")
                    .referenceId(transfer.getTransferNumber())
                    .notes("Transferencia enviada a " + transfer.getDestinationWarehouse().getName())
                    .build();
            var outgoing = movementService.processMovementWithUser(outRequest, currentUser);

            // 2. Entrada a almacén destino
            InventoryMovementRequest inRequest = InventoryMovementRequest.builder()
                    .productId(item.getProduct().getProductId())
                    .warehouseId(transfer.getDestinationWarehouse().getWarehouseId())
                    .movementType(MovementType.TRANSFER_IN)
                    .unitCost(outgoing.getUnitCost())
                    .quantity(item.getQuantityRequested())
                    .referenceType("STOCK_TRANSFER")
                    .referenceId(transfer.getTransferNumber())
                    .notes("Transferencia recibida desde " + transfer.getSourceWarehouse().getName())
                    .build();
            movementService.processMovementWithUser(inRequest, currentUser);
            item.setQuantitySent(item.getQuantityRequested());
            item.setQuantityReceived(item.getQuantityRequested());
        }

        transfer.setStatus(TransferStatus.COMPLETED);
        transfer.setApprovedBy(currentUser);
        transfer.setCompletedDate(LocalDateTime.now());

        log.info("Transferencia {} completada exitosamente.", transfer.getTransferNumber());
        return toDto(transferRepository.save(transfer));
    }

    private String generateTransferNumber() {
        String dateStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String shortId = UUID.randomUUID().toString().substring(0, 5).toUpperCase();
        return String.format("TRF-%s-%s", dateStr, shortId);
    }

    public StockTransferDto toDto(StockTransfer t) {
        List<StockTransferDto.TransferItemDto> itemDtos = t.getItems().stream()
                .map(item -> StockTransferDto.TransferItemDto.builder()
                        .transferItemId(item.getTransferItemId())
                        .productId(item.getProduct().getProductId())
                        .productSku(item.getProduct().getSku())
                        .productName(item.getProduct().getName())
                        .quantityRequested(item.getQuantityRequested())
                        .quantitySent(item.getQuantitySent())
                        .quantityReceived(item.getQuantityReceived())
                        .build())
                .collect(Collectors.toList());

        return StockTransferDto.builder()
                .transferId(t.getTransferId())
                .transferNumber(t.getTransferNumber())
                .sourceWarehouseId(t.getSourceWarehouse().getWarehouseId())
                .sourceWarehouseName(t.getSourceWarehouse().getName())
                .destinationWarehouseId(t.getDestinationWarehouse().getWarehouseId())
                .destinationWarehouseName(t.getDestinationWarehouse().getName())
                .status(t.getStatus())
                .requestedByUsername(t.getRequestedBy() != null ? t.getRequestedBy().getUsername() : "")
                .approvedByUsername(t.getApprovedBy() != null ? t.getApprovedBy().getUsername() : null)
                .transferDate(t.getTransferDate())
                .completedDate(t.getCompletedDate())
                .notes(t.getNotes())
                .items(itemDtos)
                .build();
    }
}
