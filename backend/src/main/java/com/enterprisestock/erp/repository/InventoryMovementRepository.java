package com.enterprisestock.erp.repository;

import com.enterprisestock.erp.model.entity.InventoryMovement;
import com.enterprisestock.erp.model.entity.MovementType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface InventoryMovementRepository extends JpaRepository<InventoryMovement, Long> {

    Page<InventoryMovement> findByProductProductIdOrderByCreatedAtDesc(Long productId, Pageable pageable);

    Page<InventoryMovement> findByWarehouseWarehouseIdOrderByCreatedAtDesc(Long warehouseId, Pageable pageable);

    @Query("SELECT m FROM InventoryMovement m WHERE " +
           "(:productId IS NULL OR m.product.productId = :productId) AND " +
           "(:warehouseId IS NULL OR m.warehouse.warehouseId = :warehouseId) AND " +
           "(:movementType IS NULL OR m.movementType = :movementType) AND " +
           "(:startDate IS NULL OR m.createdAt >= :startDate) AND " +
           "(:endDate IS NULL OR m.createdAt <= :endDate) " +
           "ORDER BY m.createdAt DESC")
    Page<InventoryMovement> searchKardex(
            @Param("productId") Long productId,
            @Param("warehouseId") Long warehouseId,
            @Param("movementType") MovementType movementType,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate,
            Pageable pageable
    );
}
