package com.enterprisestock.erp.controller;

import com.enterprisestock.erp.model.dto.ApiResponse;
import com.enterprisestock.erp.model.dto.PageResponse;
import com.enterprisestock.erp.model.dto.ProductCreateRequest;
import com.enterprisestock.erp.model.dto.ProductDto;
import com.enterprisestock.erp.service.ProductService;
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
@RequestMapping("/products")
@RequiredArgsConstructor
@Tag(name = "Productos", description = "Gestión del catálogo maestro de productos y SKUs")
public class ProductController {

    private final ProductService productService;

    @GetMapping
    @Operation(summary = "Búsqueda y paginación de productos con filtros")
    public ResponseEntity<ApiResponse<PageResponse<ProductDto>>> search(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Integer isActive,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 10, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.ok(productService.search(categoryId, isActive, search, pageable)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtener producto por ID con saldo total consolidado")
    public ResponseEntity<ApiResponse<ProductDto>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(productService.findById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Crear nuevo producto e inicializar saldos en almacenes")
    public ResponseEntity<ApiResponse<ProductDto>> create(@Valid @RequestBody ProductCreateRequest request) {
        ProductDto created = productService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Producto creado exitosamente"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_MANAGER')")
    @Operation(summary = "Actualizar producto existente")
    public ResponseEntity<ApiResponse<ProductDto>> update(@PathVariable Long id, @Valid @RequestBody ProductCreateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(productService.update(id, request), "Producto actualizado exitosamente"));
    }
}
