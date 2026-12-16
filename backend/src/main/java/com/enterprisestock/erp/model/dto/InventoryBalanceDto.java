package com.enterprisestock.erp.model.dto;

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
public class InventoryBalanceDto {
    private Long balanceId;
    private Long warehouseId;
    private String warehouseCode;
    private String warehouseName;
    private Long productId;
    private String productSku;
    private String productName;
    private String categoryName;
    private String unitOfMeasure;
    private BigDecimal currentQuantity;
    private BigDecimal reservedQuantity;
    private BigDecimal availableQuantity;
    private BigDecimal averageUnitCost;
    private BigDecimal totalValue;
    private BigDecimal minStockLevel;
    private String alertStatus; // NORMAL, WARNING_LOW_STOCK, CRITICAL_OUT_OF_STOCK
    private LocalDateTime lastMovementDate;
}
