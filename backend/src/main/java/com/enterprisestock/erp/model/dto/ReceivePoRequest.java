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
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReceivePoRequest {

    private String notes;

    @NotEmpty(message = "Debe indicar al menos una línea a recibir")
    @Valid
    private List<ReceiveItemRequest> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReceiveItemRequest {
        @NotNull(message = "El item de la orden es obligatorio")
        private Long poItemId;

        @NotNull(message = "La cantidad recibida es obligatoria")
        @DecimalMin(value = "0.0001", message = "La cantidad a recibir debe ser mayor a 0")
        private BigDecimal quantityReceived;
    }
}
