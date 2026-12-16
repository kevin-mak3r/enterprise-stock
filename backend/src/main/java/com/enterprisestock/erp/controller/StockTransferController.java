package com.enterprisestock.erp.controller;

import com.enterprisestock.erp.model.dto.ApiResponse;
import com.enterprisestock.erp.model.dto.PageResponse;
import com.enterprisestock.erp.model.dto.StockTransferDto;
import com.enterprisestock.erp.model.dto.StockTransferRequest;
import com.enterprisestock.erp.model.entity.TransferStatus;
import com.enterprisestock.erp.service.StockTransferService;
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
@RequestMapping("/transfers")
@RequiredArgsConstructor
@Tag(name = "Transferencias de Stock", description = "Movimientos y traslados de mercadería entre almacenes")
public class StockTransferController {

    private final StockTransferService transferService;

    @GetMapping
    @Operation(summary = "Listar transferencias con filtro opcional de estado")
    public ResponseEntity<ApiResponse<PageResponse<StockTransferDto>>> list(
            @RequestParam(required = false) TransferStatus status,
            @PageableDefault(size = 10, sort = "transferDate", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.ok(transferService.findAll(status, pageable)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener detalle de transferencia")
    public ResponseEntity<ApiResponse<StockTransferDto>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(transferService.findById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Crear solicitud de transferencia entre almacenes")
    public ResponseEntity<ApiResponse<StockTransferDto>> create(@Valid @RequestBody StockTransferRequest request) {
        StockTransferDto created = transferService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Transferencia registrada"));
    }

    @PostMapping("/{id}/complete")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Completar transferencia ejecutando salidas y entradas atómicas")
    public ResponseEntity<ApiResponse<StockTransferDto>> complete(@PathVariable Long id) {
        StockTransferDto completed = transferService.completeTransfer(id);
        return ResponseEntity.ok(ApiResponse.ok(completed, "Transferencia completada exitosamente"));
    }
}
