package com.enterprisestock.erp.model.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardSummaryDto {
    private long totalProducts;
    private long totalWarehouses;
    private long totalSuppliers;
    private long pendingPurchaseOrders;
    private BigDecimal totalInventoryValue;
    private long lowStockAlertsCount;
    private long movementsTodayCount;
    private List<StockAlertDto> topAlerts;
    private List<InventoryMovementDto> recentMovements;
}
