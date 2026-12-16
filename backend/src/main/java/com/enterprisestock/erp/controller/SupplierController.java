package com.enterprisestock.erp.controller;

import com.enterprisestock.erp.model.dto.ApiResponse;
import com.enterprisestock.erp.model.dto.SupplierDto;
import com.enterprisestock.erp.service.SupplierService;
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
@RequestMapping("/suppliers")
@RequiredArgsConstructor
@Tag(name = "Proveedores", description = "Gestión de proveedores comerciales y compras")
public class SupplierController {

    private final SupplierService supplierService;

    @GetMapping
    @Operation(summary = "Listar todos los proveedores activos")
    public ResponseEntity<ApiResponse<List<SupplierDto>>> listAll() {
        return ResponseEntity.ok(ApiResponse.ok(supplierService.findAllActive()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener proveedor por ID")
    public ResponseEntity<ApiResponse<SupplierDto>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(supplierService.findById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Crear nuevo proveedor")
    public ResponseEntity<ApiResponse<SupplierDto>> create(@Valid @RequestBody SupplierDto dto) {
        SupplierDto created = supplierService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Proveedor creado exitosamente"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Actualizar datos de proveedor")
    public ResponseEntity<ApiResponse<SupplierDto>> update(@PathVariable Long id, @Valid @RequestBody SupplierDto dto) {
        return ResponseEntity.ok(ApiResponse.ok(supplierService.update(id, dto), "Proveedor actualizado exitosamente"));
    }
}
