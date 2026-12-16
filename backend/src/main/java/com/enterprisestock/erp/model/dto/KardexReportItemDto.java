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
public class KardexReportItemDto {
    private Long movementId;
    private String movementNumber;
    private LocalDateTime movementDate;
    private Long productId;
    private String sku;
    private String productName;
    private String categoryName;
    private Long warehouseId;
    private String warehouseName;
    private MovementType movementType;
    private BigDecimal qtyIn;
    private BigDecimal qtyOut;
    private BigDecimal unitCost;
    private BigDecimal totalCost;
    private BigDecimal previousBalance;
    private BigDecimal newBalance;
    private String referenceType;
    private String referenceId;
    private String operatorUser;
    private String notes;
}
