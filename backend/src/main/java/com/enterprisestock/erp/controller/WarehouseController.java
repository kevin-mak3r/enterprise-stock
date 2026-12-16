package com.enterprisestock.erp.controller;

import com.enterprisestock.erp.model.dto.ApiResponse;
import com.enterprisestock.erp.model.dto.WarehouseDto;
import com.enterprisestock.erp.service.WarehouseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/warehouses")
@RequiredArgsConstructor
@Tag(name = "Almacenes", description = "Gestión de sedes físicas y centros de distribución")
public class WarehouseController {

    private final WarehouseService warehouseService;

    @GetMapping
    @Operation(summary = "Listar todos los almacenes activos")
    public ResponseEntity<ApiResponse<List<WarehouseDto>>> listAll() {
        return ResponseEntity.ok(ApiResponse.ok(warehouseService.findAllActive()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener almacén por ID")
    public ResponseEntity<ApiResponse<WarehouseDto>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(warehouseService.findById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Crear nuevo almacén")
    public ResponseEntity<ApiResponse<WarehouseDto>> create(@Valid @RequestBody WarehouseDto dto) {
        WarehouseDto created = warehouseService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Almacén creado exitosamente"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Actualizar información de almacén")
    public ResponseEntity<ApiResponse<WarehouseDto>> update(@PathVariable Long id, @Valid @RequestBody WarehouseDto dto) {
        return ResponseEntity.ok(ApiResponse.ok(warehouseService.update(id, dto), "Almacén actualizado exitosamente"));
    }
}
