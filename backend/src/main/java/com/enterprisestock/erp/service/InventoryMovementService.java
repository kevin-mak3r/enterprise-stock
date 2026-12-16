package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.InsufficientStockException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.InventoryBalanceDto;
import com.enterprisestock.erp.model.dto.InventoryMovementDto;
import com.enterprisestock.erp.model.dto.InventoryMovementRequest;
import com.enterprisestock.erp.model.dto.PageResponse;
import com.enterprisestock.erp.model.entity.*;
import com.enterprisestock.erp.repository.InventoryBalanceRepository;
import com.enterprisestock.erp.repository.InventoryMovementRepository;
import com.enterprisestock.erp.repository.ProductRepository;
import com.enterprisestock.erp.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class InventoryMovementService {

    private final InventoryBalanceRepository balanceRepository;
    private final InventoryMovementRepository movementRepository;
    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;
    private final AuthService authService;

    /**
     * Procesamiento Transaccional y Atómico de Movimientos de Inventario.
     * Utiliza bloqueo pesimista a nivel de fila (PESSIMISTIC_WRITE) en Oracle Database
     * para asegurar aislamiento estricto y evitar condiciones de carrera concurrentes.
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public InventoryMovementDto processMovement(InventoryMovementRequest request) {
        User currentUser = authService.getCurrentUser();
        return processMovementWithUser(request, currentUser);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public InventoryMovementDto processMovementWithUser(InventoryMovementRequest request, User user) {
        if (request.getQuantity() == null || request.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("INVALID_QUANTITY", "La cantidad del movimiento debe ser estrictamente mayor a 0");
        }

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Producto", "id", request.getProductId()));

        Warehouse warehouse = warehouseRepository.findById(request.getWarehouseId())
                .orElseThrow(() -> new ResourceNotFoundException("Almacén", "id", request.getWarehouseId()));

        // Obtener o crear saldo inicial si no existía previamente
        InventoryBalance balance = balanceRepository.findWithLockByWarehouseIdAndProductId(
                warehouse.getWarehouseId(), product.getProductId()
        ).orElseGet(() -> {
            InventoryBalance newBalance = InventoryBalance.builder()
                    .warehouse(warehouse)
                    .product(product)
                    .currentQuantity(BigDecimal.ZERO)
                    .reservedQuantity(BigDecimal.ZERO)
                    .averageUnitCost(product.getCostPrice() != null ? product.getCostPrice() : BigDecimal.ZERO)
                    .build();
            return balanceRepository.saveAndFlush(newBalance);
        });

        BigDecimal previousBalance = balance.getCurrentQuantity();
        BigDecimal unitCost = request.getUnitCost() != null ? request.getUnitCost() : balance.getAverageUnitCost();
        BigDecimal totalCost = request.getQuantity().multiply(unitCost).setScale(4, RoundingMode.HALF_UP);
        BigDecimal newBalance;
        BigDecimal newAverageCost = balance.getAverageUnitCost();

        MovementType type = request.getMovementType();

        // 1. Validar lógica de Entrada vs Salida
        if (type == MovementType.IN_PURCHASE || type == MovementType.TRANSFER_IN || type == MovementType.ADJUST_IN) {
            // Movimiento de Entrada: Aumenta saldo
            newBalance = previousBalance.add(request.getQuantity());

            // Recalcular Costo Promedio Ponderado para compras o entradas valorizadas
            if (newBalance.compareTo(BigDecimal.ZERO) > 0 && request.getUnitCost() != null && request.getUnitCost().compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal previousTotalVal = previousBalance.multiply(balance.getAverageUnitCost());
                BigDecimal incomingVal = request.getQuantity().multiply(request.getUnitCost());
                newAverageCost = previousTotalVal.add(incomingVal).divide(newBalance, 4, RoundingMode.HALF_UP);
            }
        } else {
            // Movimiento de Salida (OUT_SALE, TRANSFER_OUT, ADJUST_OUT): Valida stock disponible
            BigDecimal available = balance.getAvailableQuantity();
            if (available.compareTo(request.getQuantity()) < 0) {
                throw new InsufficientStockException(
                        product.getSku(),
                        warehouse.getName(),
                        available,
                        request.getQuantity()
                );
            }

            newBalance = previousBalance.subtract(request.getQuantity());
            // El costo en salidas se valúa al costo promedio actual
            unitCost = balance.getAverageUnitCost();
            totalCost = request.getQuantity().multiply(unitCost).setScale(4, RoundingMode.HALF_UP);
        }

        // 2. Generar número correlativo de movimiento
        String movementNumber = generateMovementNumber();

        // 3. Crear y persistir el registro en el Kardex
        InventoryMovement movement = InventoryMovement.builder()
                .movementNumber(movementNumber)
                .movementType(type)
                .product(product)
                .warehouse(warehouse)
                .quantity(request.getQuantity())
                .unitCost(unitCost)
                .totalCost(totalCost)
                .previousBalance(previousBalance)
                .newBalance(newBalance)
                .referenceType(request.getReferenceType())
                .referenceId(request.getReferenceId())
                .user(user)
                .notes(request.getNotes())
                .build();

        InventoryMovement savedMovement = movementRepository.save(movement);

        // 4. Actualizar el saldo del almacén
        balance.setCurrentQuantity(newBalance);
        balance.setAverageUnitCost(newAverageCost);
        balance.setLastMovementDate(LocalDateTime.now());
        balanceRepository.save(balance);

        log.info("Movimiento {} ({}) ejecutado para Producto {} en Almacén {}. Saldo ant: {}, nuevo: {}",
                movementNumber, type, product.getSku(), warehouse.getCode(), previousBalance, newBalance);

        return toDto(savedMovement);
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryBalanceDto> filterBalances(Long warehouseId, Long productId, Pageable pageable) {
        Page<InventoryBalance> page = balanceRepository.filterBalances(warehouseId, productId, pageable);
        return PageResponse.of(page.map(this::toBalanceDto));
    }

    private String generateMovementNumber() {
        String dateStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String shortId = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return String.format("MOV-%s-%s", dateStr, shortId);
    }

    public InventoryMovementDto toDto(InventoryMovement m) {
        return InventoryMovementDto.builder()
                .movementId(m.getMovementId())
                .movementNumber(m.getMovementNumber())
                .movementType(m.getMovementType())
                .productId(m.getProduct().getProductId())
                .productSku(m.getProduct().getSku())
                .productName(m.getProduct().getName())
                .warehouseId(m.getWarehouse().getWarehouseId())
                .warehouseName(m.getWarehouse().getName())
                .quantity(m.getQuantity())
                .unitCost(m.getUnitCost())
                .totalCost(m.getTotalCost())
                .previousBalance(m.getPreviousBalance())
                .newBalance(m.getNewBalance())
                .referenceType(m.getReferenceType())
                .referenceId(m.getReferenceId())
                .operatorUsername(m.getUser() != null ? m.getUser().getUsername() : "SISTEMA")
                .notes(m.getNotes())
                .createdAt(m.getCreatedAt())
                .build();
    }

    public InventoryBalanceDto toBalanceDto(InventoryBalance ib) {
        BigDecimal available = ib.getAvailableQuantity();
        BigDecimal minStock = ib.getProduct().getMinStockLevel();
        String alertStatus = "NORMAL";
        if (available.compareTo(BigDecimal.ZERO) <= 0) {
            alertStatus = "CRITICAL_OUT_OF_STOCK";
        } else if (available.compareTo(minStock) <= 0) {
            alertStatus = "WARNING_LOW_STOCK";
        }

        BigDecimal totalVal = ib.getCurrentQuantity().multiply(ib.getAverageUnitCost()).setScale(2, RoundingMode.HALF_UP);

        return InventoryBalanceDto.builder()
                .balanceId(ib.getBalanceId())
                .warehouseId(ib.getWarehouse().getWarehouseId())
                .warehouseCode(ib.getWarehouse().getCode())
                .warehouseName(ib.getWarehouse().getName())
                .productId(ib.getProduct().getProductId())
                .productSku(ib.getProduct().getSku())
                .productName(ib.getProduct().getName())
                .categoryName(ib.getProduct().getCategory() != null ? ib.getProduct().getCategory().getName() : "")
                .unitOfMeasure(ib.getProduct().getUnitOfMeasure())
                .currentQuantity(ib.getCurrentQuantity())
                .reservedQuantity(ib.getReservedQuantity())
                .availableQuantity(available)
                .averageUnitCost(ib.getAverageUnitCost())
                .totalValue(totalVal)
                .minStockLevel(minStock)
                .alertStatus(alertStatus)
                .lastMovementDate(ib.getLastMovementDate())
                .build();
    }
}
