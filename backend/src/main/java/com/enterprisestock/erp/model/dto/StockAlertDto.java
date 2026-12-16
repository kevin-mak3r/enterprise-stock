package com.enterprisestock.erp.model.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockAlertDto {
    private Long productId;
    private String productSku;
    private String productName;
    private String categoryName;
    private Long warehouseId;
    private String warehouseName;
    private BigDecimal currentQuantity;
    private BigDecimal reservedQuantity;
    private BigDecimal availableQuantity;
    private BigDecimal minStockLevel;
    private BigDecimal maxStockLevel;
    private String alertStatus; // CRITICAL_OUT_OF_STOCK, WARNING_LOW_STOCK
    private BigDecimal recommendedReorderQty;
}
