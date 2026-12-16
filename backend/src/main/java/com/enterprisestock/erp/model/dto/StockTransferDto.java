package com.enterprisestock.erp.model.dto;

import com.enterprisestock.erp.model.entity.TransferStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockTransferDto {
    private Long transferId;
    private String transferNumber;
    private Long sourceWarehouseId;
    private String sourceWarehouseName;
    private Long destinationWarehouseId;
    private String destinationWarehouseName;
    private TransferStatus status;
    private String requestedByUsername;
    private String approvedByUsername;
    private LocalDateTime transferDate;
    private LocalDateTime completedDate;
    private String notes;
    private List<TransferItemDto> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TransferItemDto {
        private Long transferItemId;
        private Long productId;
        private String productSku;
        private String productName;
        private BigDecimal quantityRequested;
        private BigDecimal quantitySent;
        private BigDecimal quantityReceived;
    }
}
