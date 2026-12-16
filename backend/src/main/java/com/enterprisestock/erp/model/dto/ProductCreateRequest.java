package com.enterprisestock.erp.model.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductCreateRequest {
    @NotBlank(message = "El código SKU es obligatorio")
    private String sku;

    private String barcode;

    @NotBlank(message = "El nombre del producto es obligatorio")
    private String name;

    private String description;

    @NotNull(message = "La categoría es obligatoria")
    private Long categoryId;

    @Builder.Default
    private String unitOfMeasure = "UND";

    @NotNull(message = "El precio de costo es obligatorio")
    @DecimalMin(value = "0.0", message = "El costo no puede ser negativo")
    private BigDecimal costPrice;

    @NotNull(message = "El precio de venta es obligatorio")
    @DecimalMin(value = "0.0", message = "El precio de venta no puede ser negativo")
    private BigDecimal sellingPrice;

    @DecimalMin(value = "0.0", message = "El stock mínimo no puede ser negativo")
    @Builder.Default
    private BigDecimal minStockLevel = BigDecimal.valueOf(5);

    @DecimalMin(value = "1.0", message = "El stock máximo debe ser mayor a 0")
    @Builder.Default
    private BigDecimal maxStockLevel = BigDecimal.valueOf(1000);

    @Builder.Default
    private Integer isActive = 1;
}
