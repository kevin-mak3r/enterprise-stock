package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.CategoryDto;
import com.enterprisestock.erp.model.entity.Category;
import com.enterprisestock.erp.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    @Transactional(readOnly = true)
    public List<CategoryDto> findAllActive() {
        return categoryRepository.findByIsActiveOrderByCodeAsc(1).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CategoryDto findById(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría", "id", id));
        return toDto(category);
    }

    @Transactional
    public CategoryDto create(CategoryDto dto) {
        if (categoryRepository.existsByCode(dto.getCode())) {
            throw new BusinessException("DUPLICATE_CODE", "Ya existe una categoría con el código: " + dto.getCode());
        }

        Category category = Category.builder()
                .code(dto.getCode().toUpperCase().trim())
                .name(dto.getName().trim())
                .description(dto.getDescription())
                .isActive(dto.getIsActive() != null ? dto.getIsActive() : 1)
                .build();

        return toDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto update(Long id, CategoryDto dto) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Categoría", "id", id));

        category.setName(dto.getName().trim());
        category.setDescription(dto.getDescription());
        if (dto.getIsActive() != null) {
            category.setIsActive(dto.getIsActive());
        }

        return toDto(categoryRepository.save(category));
    }

    public CategoryDto toDto(Category c) {
        return CategoryDto.builder()
                .categoryId(c.getCategoryId())
                .code(c.getCode())
                .name(c.getName())
                .description(c.getDescription())
                .isActive(c.getIsActive())
                .createdAt(c.getCreatedAt())
                .build();
    }
}
