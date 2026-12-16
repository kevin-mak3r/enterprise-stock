package com.enterprisestock.erp.model.dto;

import com.enterprisestock.erp.model.entity.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseOrderDto {
    private Long poId;
    private String poNumber;
    private Long supplierId;
    private String supplierName;
    private Long targetWarehouseId;
    private String targetWarehouseName;
    private LocalDate orderDate;
    private LocalDate expectedDate;
    private OrderStatus status;
    private BigDecimal subtotal;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;
    private String createdByUsername;
    private String notes;
    private LocalDateTime createdAt;
    private List<PoItemDto> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PoItemDto {
        private Long poItemId;
        private Long productId;
        private String productSku;
        private String productName;
        private BigDecimal quantityOrdered;
        private BigDecimal quantityReceived;
        private BigDecimal unitPrice;
        private BigDecimal lineTotal;
    }
}
