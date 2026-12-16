package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.SupplierDto;
import com.enterprisestock.erp.model.entity.Supplier;
import com.enterprisestock.erp.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SupplierService {

    private final SupplierRepository supplierRepository;

    @Transactional(readOnly = true)
    public List<SupplierDto> findAllActive() {
        return supplierRepository.findByIsActiveOrderByCompanyNameAsc(1).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SupplierDto findById(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor", "id", id));
        return toDto(supplier);
    }

    @Transactional
    public SupplierDto create(SupplierDto dto) {
        if (supplierRepository.existsByTaxId(dto.getTaxId())) {
            throw new BusinessException("DUPLICATE_TAX_ID", "Ya existe un proveedor con RUC / Tax ID: " + dto.getTaxId());
        }

        Supplier supplier = Supplier.builder()
                .taxId(dto.getTaxId().trim())
                .companyName(dto.getCompanyName().trim())
                .contactName(dto.getContactName())
                .email(dto.getEmail())
                .phone(dto.getPhone())
                .address(dto.getAddress())
                .city(dto.getCity())
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : 1)
                .build();

        return toDto(supplierRepository.save(supplier));
    }

    @Transactional
    public SupplierDto update(Long id, SupplierDto dto) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor", "id", id));

        supplier.setCompanyName(dto.getCompanyName().trim());
        supplier.setContactName(dto.getContactName());
        supplier.setEmail(dto.getEmail());
        supplier.setPhone(dto.getPhone());
        supplier.setAddress(dto.getAddress());
        supplier.setCity(dto.getCity());
        if (dto.getIsActive() != null) {
            supplier.setIsActive(dto.getIsActive());
        }

        return toDto(supplierRepository.save(supplier));
    }

    public SupplierDto toDto(Supplier s) {
        return SupplierDto.builder()
                .supplierId(s.getSupplierId())
                .taxId(s.getTaxId())
                .companyName(s.getCompanyName())
                .contactName(s.getContactName())
                .email(s.getEmail())
                .phone(s.getPhone())
                .address(s.getAddress())
                .city(s.getCity())
                .isActive(s.getIsActive())
                .createdAt(s.getCreatedAt())
                .build();
    }
}
