package com.enterprisestock.erp.service;

import com.enterprisestock.erp.model.dto.DashboardSummaryDto;
import com.enterprisestock.erp.model.dto.InventoryMovementDto;
import com.enterprisestock.erp.model.dto.StockAlertDto;
import com.enterprisestock.erp.model.entity.InventoryBalance;
import com.enterprisestock.erp.model.entity.OrderStatus;
import com.enterprisestock.erp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final ProductRepository productRepository;
    private final WarehouseRepository warehouseRepository;
    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository poRepository;
    private final InventoryBalanceRepository balanceRepository;
    private final InventoryMovementRepository movementRepository;
    private final InventoryMovementService movementService;

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        long totalProducts = productRepository.count();
        long totalWarehouses = warehouseRepository.count();
        long totalSuppliers = supplierRepository.count();
        long pendingPos = poRepository.findByStatus(OrderStatus.PENDING, PageRequest.of(0, 1)).getTotalElements();

        List<InventoryBalance> allBalances = balanceRepository.findAll();
        BigDecimal totalValuation = allBalances.stream()
                .map(b -> b.getCurrentQuantity().multiply(b.getAverageUnitCost()))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        List<InventoryBalance> lowStockList = balanceRepository.findLowStockAlerts();
        List<StockAlertDto> alerts = lowStockList.stream()
                .limit(10)
                .map(this::toAlertDto)
                .collect(Collectors.toList());

        List<InventoryMovementDto> recentMovements = movementRepository
                .findAll(PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt")))
                .getContent().stream()
                .map(movementService::toDto)
                .collect(Collectors.toList());

        LocalDateTime startOfToday = LocalDate.now().atStartOfDay();
        long movementsToday = movementRepository.searchKardex(null, null, null, startOfToday, null, PageRequest.of(0, 1)).getTotalElements();

        return DashboardSummaryDto.builder()
                .totalProducts(totalProducts)
                .totalWarehouses(totalWarehouses)
                .totalSuppliers(totalSuppliers)
                .pendingPurchaseOrders(pendingPos)
                .totalInventoryValue(totalValuation)
                .lowStockAlertsCount(lowStockList.size())
                .movementsTodayCount(movementsToday)
                .topAlerts(alerts)
                .recentMovements(recentMovements)
                .build();
    }

    public StockAlertDto toAlertDto(InventoryBalance ib) {
        BigDecimal available = ib.getAvailableQuantity();
        BigDecimal min = ib.getProduct().getMinStockLevel();
        BigDecimal max = ib.getProduct().getMaxStockLevel();
        String status = available.compareTo(BigDecimal.ZERO) <= 0 ? "CRITICAL_OUT_OF_STOCK" : "WARNING_LOW_STOCK";
        BigDecimal reorderQty = max.subtract(available).max(BigDecimal.ZERO);

        return StockAlertDto.builder()
                .productId(ib.getProduct().getProductId())
                .productSku(ib.getProduct().getSku())
                .productName(ib.getProduct().getName())
                .categoryName(ib.getProduct().getCategory() != null ? ib.getProduct().getCategory().getName() : "")
                .warehouseId(ib.getWarehouse().getWarehouseId())
                .warehouseName(ib.getWarehouse().getName())
                .currentQuantity(ib.getCurrentQuantity())
                .reservedQuantity(ib.getReservedQuantity())
                .availableQuantity(available)
                .minStockLevel(min)
                .maxStockLevel(max)
                .alertStatus(status)
                .recommendedReorderQty(reorderQty)
                .build();
    }
}
