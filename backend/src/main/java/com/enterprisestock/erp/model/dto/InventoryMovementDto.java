package com.enterprisestock.erp.model.dto;

import com.enterprisestock.erp.model.entity.MovementType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InventoryMovementDto {
    private Long movementId;
    private String movementNumber;
    private MovementType movementType;
    private Long productId;
    private String productSku;
    private String productName;
    private Long warehouseId;
    private String warehouseName;
    private BigDecimal quantity;
    private BigDecimal unitCost;
    private BigDecimal totalCost;
    private BigDecimal previousBalance;
    private BigDecimal newBalance;
    private String referenceType;
    private String referenceId;
    private String operatorUsername;
    private String notes;
    private LocalDateTime createdAt;
}
