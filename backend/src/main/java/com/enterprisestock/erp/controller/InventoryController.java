package com.enterprisestock.erp.controller;

import com.enterprisestock.erp.model.dto.*;
import com.enterprisestock.erp.model.entity.MovementType;
import com.enterprisestock.erp.service.DashboardService;
import com.enterprisestock.erp.service.InventoryMovementService;
import com.enterprisestock.erp.service.KardexService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/inventory")
@RequiredArgsConstructor
@Tag(name = "Inventario y Kardex", description = "Control transaccional de saldos, movimientos y kardex valorizado")
public class InventoryController {

    private final InventoryMovementService movementService;
    private final KardexService kardexService;
    private final DashboardService dashboardService;

    @GetMapping("/balances")
    @Operation(summary = "Consultar saldos de inventario por almacén y producto")
    public ResponseEntity<ApiResponse<PageResponse<InventoryBalanceDto>>> getBalances(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) Long productId,
            @PageableDefault(size = 15, sort = "updatedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.ok(movementService.filterBalances(warehouseId, productId, pageable)));
    }

    @PostMapping("/movements")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_OPERATOR')")
    @Operation(summary = "Procesar movimiento de inventario transaccional (Entrada/Salida/Ajuste)")
    public ResponseEntity<ApiResponse<InventoryMovementDto>> processMovement(
            @Valid @RequestBody InventoryMovementRequest request
    ) {
        InventoryMovementDto movement = movementService.processMovement(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(movement, "Movimiento de inventario procesado exitosamente"));
    }

    @GetMapping("/kardex")
    @Operation(summary = "Reporte Kardex valorizado con filtros avanzados")
    public ResponseEntity<ApiResponse<PageResponse<KardexReportItemDto>>> getKardex(
            @RequestParam(required = false) Long productId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) MovementType movementType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        PageResponse<KardexReportItemDto> kardex = kardexService.getKardexReport(
                productId, warehouseId, movementType, startDate, endDate, pageable
        );
        return ResponseEntity.ok(ApiResponse.ok(kardex));
    }

    @GetMapping("/alerts")
    @Operation(summary = "Listado de alertas por productos con stock crítico o bajo nivel mínimo")
    public ResponseEntity<ApiResponse<List<StockAlertDto>>> getStockAlerts() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getSummary().getTopAlerts()));
    }
}
