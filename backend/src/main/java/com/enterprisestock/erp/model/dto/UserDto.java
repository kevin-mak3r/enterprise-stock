package com.enterprisestock.erp.model.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private Long userId;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private Integer isActive;
    private List<String> roles;
    private LocalDateTime createdAt;
}
