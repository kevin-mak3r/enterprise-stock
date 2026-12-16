package com.enterprisestock.erp.model.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseOrderRequest {

    @NotNull(message = "El proveedor es obligatorio")
    private Long supplierId;

    @NotNull(message = "El almacén de destino es obligatorio")
    private Long targetWarehouseId;

    private LocalDate expectedDate;
    private String notes;

    @NotEmpty(message = "La orden de compra debe incluir al menos un producto")
    @Valid
    private List<PoItemRequest> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PoItemRequest {
        @NotNull(message = "El producto es obligatorio")
        private Long productId;

        @NotNull(message = "La cantidad es obligatoria")
        @DecimalMin(value = "0.0001", message = "La cantidad debe ser mayor a 0")
        private BigDecimal quantity;

        @NotNull(message = "El precio unitario es obligatorio")
        @DecimalMin(value = "0.0", message = "El precio no puede ser negativo")
        private BigDecimal unitPrice;
    }
}
