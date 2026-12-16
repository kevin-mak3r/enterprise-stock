package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.InsufficientStockException;
import com.enterprisestock.erp.model.dto.InventoryMovementDto;
import com.enterprisestock.erp.model.dto.InventoryMovementRequest;
import com.enterprisestock.erp.model.entity.*;
import com.enterprisestock.erp.repository.InventoryBalanceRepository;
import com.enterprisestock.erp.repository.InventoryMovementRepository;
import com.enterprisestock.erp.repository.ProductRepository;
import com.enterprisestock.erp.repository.WarehouseRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryMovementServiceTest {

    @Mock
    private InventoryBalanceRepository balanceRepository;
    @Mock
    private InventoryMovementRepository movementRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private WarehouseRepository warehouseRepository;
    @Mock
    private AuthService authService;

    @InjectMocks
    private InventoryMovementService movementService;

    private Product sampleProduct;
    private Warehouse sampleWarehouse;
    private User sampleUser;
    private InventoryBalance sampleBalance;

    @BeforeEach
    void setUp() {
        Category category = Category.builder().categoryId(1L).code("CAT-ELEC").name("Electrónica").build();

        sampleProduct = Product.builder()
                .productId(100L)
                .sku("PRD-TEST-001")
                .name("Laptop Test")
                .category(category)
                .costPrice(BigDecimal.valueOf(1000))
                .minStockLevel(BigDecimal.valueOf(5))
                .build();

        sampleWarehouse = Warehouse.builder()
                .warehouseId(10L)
                .code("ALM-01")
                .name("Almacén Principal")
                .build();

        sampleUser = User.builder()
                .userId(1L)
                .username("admin")
                .fullName("Admin Test")
                .build();

        sampleBalance = InventoryBalance.builder()
                .balanceId(1L)
                .product(sampleProduct)
                .warehouse(sampleWarehouse)
                .currentQuantity(BigDecimal.valueOf(20))
                .reservedQuantity(BigDecimal.ZERO)
                .averageUnitCost(BigDecimal.valueOf(1000))
                .build();
    }

    @Test
    @DisplayName("Debe procesar entrada de inventario (IN_PURCHASE) y aumentar saldo")
    void testProcessInboundMovement() {
        when(productRepository.findById(100L)).thenReturn(Optional.of(sampleProduct));
        when(warehouseRepository.findById(10L)).thenReturn(Optional.of(sampleWarehouse));
        when(balanceRepository.findWithLockByWarehouseIdAndProductId(10L, 100L)).thenReturn(Optional.of(sampleBalance));
        when(movementRepository.save(any(InventoryMovement.class))).thenAnswer(invocation -> {
            InventoryMovement m = invocation.getArgument(0);
            m.setMovementId(501L);
            return m;
        });

        InventoryMovementRequest request = InventoryMovementRequest.builder()
                .productId(100L)
                .warehouseId(10L)
                .movementType(MovementType.IN_PURCHASE)
                .quantity(BigDecimal.valueOf(10))
                .unitCost(BigDecimal.valueOf(1200))
                .referenceType("PURCHASE_ORDER")
                .referenceId("PO-001")
                .notes("Ingreso de prueba")
                .build();

        InventoryMovementDto result = movementService.processMovementWithUser(request, sampleUser);

        assertThat(result).isNotNull();
        assertThat(result.getPreviousBalance()).isEqualByComparingTo(BigDecimal.valueOf(20));
        assertThat(result.getNewBalance()).isEqualByComparingTo(BigDecimal.valueOf(30));
        assertThat(result.getQuantity()).isEqualByComparingTo(BigDecimal.valueOf(10));
        verify(balanceRepository).save(sampleBalance);
        assertThat(sampleBalance.getCurrentQuantity()).isEqualByComparingTo(BigDecimal.valueOf(30));
    }

    @Test
    @DisplayName("Debe procesar salida de inventario (OUT_SALE) cuando hay stock suficiente")
    void testProcessOutboundMovementSuccess() {
        when(productRepository.findById(100L)).thenReturn(Optional.of(sampleProduct));
        when(warehouseRepository.findById(10L)).thenReturn(Optional.of(sampleWarehouse));
        when(balanceRepository.findWithLockByWarehouseIdAndProductId(10L, 100L)).thenReturn(Optional.of(sampleBalance));
        when(movementRepository.save(any(InventoryMovement.class))).thenAnswer(invocation -> {
            InventoryMovement m = invocation.getArgument(0);
            m.setMovementId(502L);
            return m;
        });

        InventoryMovementRequest request = InventoryMovementRequest.builder()
                .productId(100L)
                .warehouseId(10L)
                .movementType(MovementType.OUT_SALE)
                .quantity(BigDecimal.valueOf(5))
                .notes("Salida por venta")
                .build();

        InventoryMovementDto result = movementService.processMovementWithUser(request, sampleUser);

        assertThat(result).isNotNull();
        assertThat(result.getPreviousBalance()).isEqualByComparingTo(BigDecimal.valueOf(20));
        assertThat(result.getNewBalance()).isEqualByComparingTo(BigDecimal.valueOf(15));
        assertThat(sampleBalance.getCurrentQuantity()).isEqualByComparingTo(BigDecimal.valueOf(15));
    }

    @Test
    @DisplayName("Debe lanzar InsufficientStockException y bloquear salida si la cantidad supera el disponible")
    void testProcessOutboundMovementThrowsInsufficientStock() {
        when(productRepository.findById(100L)).thenReturn(Optional.of(sampleProduct));
        when(warehouseRepository.findById(10L)).thenReturn(Optional.of(sampleWarehouse));
        when(balanceRepository.findWithLockByWarehouseIdAndProductId(10L, 100L)).thenReturn(Optional.of(sampleBalance));

        InventoryMovementRequest request = InventoryMovementRequest.builder()
                .productId(100L)
                .warehouseId(10L)
                .movementType(MovementType.OUT_SALE)
                .quantity(BigDecimal.valueOf(999)) // Supera las 20 disponibles
                .notes("Intento de sobredibujo")
                .build();

        assertThatThrownBy(() -> movementService.processMovementWithUser(request, sampleUser))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("Stock insuficiente");

        verify(movementRepository, never()).save(any());
        verify(balanceRepository, never()).save(any());
        assertThat(sampleBalance.getCurrentQuantity()).isEqualByComparingTo(BigDecimal.valueOf(20));
    }
}
