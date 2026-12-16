package com.enterprisestock.erp.model.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SupplierDto {
    private Long supplierId;

    @NotBlank(message = "El RUC / Tax ID es obligatorio")
    private String taxId;

    @NotBlank(message = "La razón social es obligatoria")
    private String companyName;

    private String contactName;
    private String email;
    private String phone;
    private String address;
    private String city;
    private Integer isActive;
    private LocalDateTime createdAt;
}
