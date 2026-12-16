package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.WarehouseDto;
import com.enterprisestock.erp.model.entity.Warehouse;
import com.enterprisestock.erp.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;

    @Transactional(readOnly = true)
    public List<WarehouseDto> findAllActive() {
        return warehouseRepository.findByIsActiveOrderByNameAsc(1).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public WarehouseDto findById(Long id) {
        Warehouse warehouse = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Almacén", "id", id));
        return toDto(warehouse);
    }

    @Transactional
    public WarehouseDto create(WarehouseDto dto) {
        if (warehouseRepository.existsByCode(dto.getCode())) {
            throw new BusinessException("DUPLICATE_CODE", "Ya existe un almacén con el código: " + dto.getCode());
        }

        Warehouse warehouse = Warehouse.builder()
                .code(dto.getCode().toUpperCase().trim())
                .name(dto.getName().trim())
                .address(dto.getAddress())
                .city(dto.getCity())
                .capacity(dto.getCapacity())
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : 1)
                .build();

        return toDto(warehouseRepository.save(warehouse));
    }

    @Transactional
    public WarehouseDto update(Long id, WarehouseDto dto) {
        Warehouse warehouse = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Almacén", "id", id));

        warehouse.setName(dto.getName().trim());
        warehouse.setAddress(dto.getAddress());
        warehouse.setCity(dto.getCity());
        warehouse.setCapacity(dto.getCapacity());
        if (dto.getIsActive() != null) {
            warehouse.setIsActive(dto.getIsActive());
        }

        return toDto(warehouseRepository.save(warehouse));
    }

    public WarehouseDto toDto(Warehouse w) {
        return WarehouseDto.builder()
                .warehouseId(w.getWarehouseId())
                .code(w.getCode())
                .name(w.getName())
                .address(w.getAddress())
                .city(w.getCity())
                .capacity(w.getCapacity())
                .isActive(w.getIsActive())
                .createdAt(w.getCreatedAt())
                .build();
    }
}
