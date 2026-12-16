package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.exception.ResourceNotFoundException;
import com.enterprisestock.erp.model.dto.PageResponse;
import com.enterprisestock.erp.model.dto.ProductCreateRequest;
import com.enterprisestock.erp.model.dto.ProductDto;
import com.enterprisestock.erp.model.entity.Category;
import com.enterprisestock.erp.model.entity.InventoryBalance;
import com.enterprisestock.erp.model.entity.Product;
import com.enterprisestock.erp.model.entity.Warehouse;
import com.enterprisestock.erp.repository.CategoryRepository;
import com.enterprisestock.erp.repository.InventoryBalanceRepository;
import com.enterprisestock.erp.repository.ProductRepository;
import com.enterprisestock.erp.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final WarehouseRepository warehouseRepository;
    private final InventoryBalanceRepository balanceRepository;

    @Transactional(readOnly = true)
    public PageResponse<ProductDto> search(Long categoryId, Integer isActive, String search, Pageable pageable) {
        Page<Product> page = productRepository.searchProducts(categoryId, isActive, search, pageable);
        return PageResponse.of(page.map(this::toDto));
    }

    @Transactional(readOnly = true)
    public ProductDto findById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto", "id", id));
        return toDto(product);
    }

    @Transactional
    public ProductDto create(ProductCreateRequest request) {
        if (productRepository.existsBySku(request.getSku())) {
            throw new BusinessException("DUPLICATE_SKU", "Ya existe un producto con el SKU: " + request.getSku());
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoría", "id", request.getCategoryId()));

        Product product = Product.builder()
                .sku(request.getSku().toUpperCase().trim())
                .barcode(request.getBarcode())
                .name(request.getName().trim())
                .description(request.getDescription())
                .category(category)
                .unitOfMeasure(request.getUnitOfMeasure() != null ? request.getUnitOfMeasure() : "UND")
                .costPrice(request.getCostPrice())
                .sellingPrice(request.getSellingPrice())
                .minStockLevel(request.getMinStockLevel() != null ? request.getMinStockLevel() : BigDecimal.valueOf(5))
                .maxStockLevel(request.getMaxStockLevel() != null ? request.getMaxStockLevel() : BigDecimal.valueOf(1000))
                .isActive(request.getIsActive() != null ? request.getIsActive() : 1)
                .build();

        Product savedProduct = productRepository.save(product);

        // Inicializar saldos en 0 para cada almacén activo
        List<Warehouse> warehouses = warehouseRepository.findByIsActiveOrderByNameAsc(1);
        for (Warehouse w : warehouses) {
            InventoryBalance balance = InventoryBalance.builder()
                    .warehouse(w)
                    .product(savedProduct)
                    .currentQuantity(BigDecimal.ZERO)
                    .reservedQuantity(BigDecimal.ZERO)
                    .averageUnitCost(savedProduct.getCostPrice())
                    .build();
            balanceRepository.save(balance);
        }

        return toDto(savedProduct);
    }

    @Transactional
    public ProductDto update(Long id, ProductCreateRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto", "id", id));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoría", "id", request.getCategoryId()));

        product.setName(request.getName().trim());
        product.setBarcode(request.getBarcode());
        product.setDescription(request.getDescription());
        product.setCategory(category);
        product.setUnitOfMeasure(request.getUnitOfMeasure());
        product.setCostPrice(request.getCostPrice());
        product.setSellingPrice(request.getSellingPrice());
        product.setMinStockLevel(request.getMinStockLevel());
        product.setMaxStockLevel(request.getMaxStockLevel());
        if (request.getIsActive() != null) {
            product.setIsActive(request.getIsActive());
        }

        return toDto(productRepository.save(product));
    }

    public ProductDto toDto(Product p) {
        List<InventoryBalance> balances = balanceRepository.findByProductProductId(p.getProductId());
        BigDecimal totalStock = balances.stream()
                .map(InventoryBalance::getAvailableQuantity)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return ProductDto.builder()
                .productId(p.getProductId())
                .sku(p.getSku())
                .barcode(p.getBarcode())
                .name(p.getName())
                .description(p.getDescription())
                .categoryId(p.getCategory() != null ? p.getCategory().getCategoryId() : null)
                .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                .unitOfMeasure(p.getUnitOfMeasure())
                .costPrice(p.getCostPrice())
                .sellingPrice(p.getSellingPrice())
                .minStockLevel(p.getMinStockLevel())
                .maxStockLevel(p.getMaxStockLevel())
                .totalStock(totalStock)
                .isActive(p.getIsActive())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }
}
