package com.enterprisestock.erp.model.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WarehouseDto {
    private Long warehouseId;

    @NotBlank(message = "El código de almacén es obligatorio")
    private String code;

    @NotBlank(message = "El nombre de almacén es obligatorio")
    private String name;

    private String address;
    private String city;
    private BigDecimal capacity;
    private Integer isActive;
    private LocalDateTime createdAt;
}
