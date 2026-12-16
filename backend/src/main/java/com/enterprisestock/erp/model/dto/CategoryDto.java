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
public class CategoryDto {
    private Long categoryId;

    @NotBlank(message = "El código de categoría es obligatorio")
    private String code;

    @NotBlank(message = "El nombre de categoría es obligatorio")
    private String name;

    private String description;
    private Integer isActive;
    private LocalDateTime createdAt;
}
