package com.enterprisestock.erp.repository;

import com.enterprisestock.erp.model.entity.InventoryBalance;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryBalanceRepository extends JpaRepository<InventoryBalance, Long> {

    Optional<InventoryBalance> findByWarehouseWarehouseIdAndProductProductId(Long warehouseId, Long productId);

    /**
     * Bloqueo pesimista de fila (SELECT ... FOR UPDATE en Oracle)
     * Imprescindible para evitar condiciones de carrera en operaciones concurrentes de inventario.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ib FROM InventoryBalance ib WHERE ib.warehouse.warehouseId = :warehouseId AND ib.product.productId = :productId")
    Optional<InventoryBalance> findWithLockByWarehouseIdAndProductId(
            @Param("warehouseId") Long warehouseId,
            @Param("productId") Long productId
    );

    List<InventoryBalance> findByProductProductId(Long productId);

    Page<InventoryBalance> findByWarehouseWarehouseId(Long warehouseId, Pageable pageable);

    @Query("SELECT ib FROM InventoryBalance ib WHERE " +
           "(:warehouseId IS NULL OR ib.warehouse.warehouseId = :warehouseId) AND " +
           "(:productId IS NULL OR ib.product.productId = :productId)")
    Page<InventoryBalance> filterBalances(
            @Param("warehouseId") Long warehouseId,
            @Param("productId") Long productId,
            Pageable pageable
    );

    /**
     * Consulta de alertas de stock mínimo (saldo disponible <= min_stock_level)
     */
    @Query("SELECT ib FROM InventoryBalance ib WHERE " +
           "(ib.currentQuantity - ib.reservedQuantity) <= ib.product.minStockLevel AND " +
           "ib.product.isActive = 1")
    List<InventoryBalance> findLowStockAlerts();
}
