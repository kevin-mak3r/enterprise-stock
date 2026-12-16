package com.enterprisestock.erp.controller;

import com.enterprisestock.erp.model.dto.*;
import com.enterprisestock.erp.model.entity.OrderStatus;
import com.enterprisestock.erp.service.PurchaseOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/purchase-orders")
@RequiredArgsConstructor
@Tag(name = "Órdenes de Compra", description = "Ciclo de vida de compras, aprobación y recepción de mercancía")
public class PurchaseOrderController {

    private final PurchaseOrderService poService;

    @GetMapping
    @Operation(summary = "Listar órdenes de compra con filtro por estado")
    public ResponseEntity<ApiResponse<PageResponse<PurchaseOrderDto>>> list(
            @RequestParam(required = false) OrderStatus status,
            @PageableDefault(size = 10, sort = "orderDate", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.ok(poService.findAll(status, pageable)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener orden de compra por ID")
    public ResponseEntity<ApiResponse<PurchaseOrderDto>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(poService.findById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Crear nueva orden de compra")
    public ResponseEntity<ApiResponse<PurchaseOrderDto>> create(@Valid @RequestBody PurchaseOrderRequest request) {
        PurchaseOrderDto created = poService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Orden de compra creada"));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Aprobar orden de compra para recepción")
    public ResponseEntity<ApiResponse<PurchaseOrderDto>> approve(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(poService.approve(id), "Orden de compra aprobada"));
    }

    @PostMapping("/{id}/receive")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER', 'ROLE_OPERATOR')")
    @Operation(summary = "Registrar recepción de mercancía e incrementar inventario")
    public ResponseEntity<ApiResponse<PurchaseOrderDto>> receiveGoods(
            @PathVariable Long id,
            @Valid @RequestBody ReceivePoRequest request
    ) {
        PurchaseOrderDto received = poService.receiveGoods(id, request);
        return ResponseEntity.ok(ApiResponse.ok(received, "Mercancía recibida e inventario actualizado"));
    }
}
