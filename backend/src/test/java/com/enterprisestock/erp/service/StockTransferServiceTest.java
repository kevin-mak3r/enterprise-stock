package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.model.dto.StockTransferDto;
import com.enterprisestock.erp.model.dto.StockTransferRequest;
import com.enterprisestock.erp.model.entity.*;
import com.enterprisestock.erp.repository.ProductRepository;
import com.enterprisestock.erp.repository.StockTransferRepository;
import com.enterprisestock.erp.repository.WarehouseRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StockTransferServiceTest {

    @Mock
    private StockTransferRepository transferRepository;
    @Mock
    private WarehouseRepository warehouseRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private InventoryMovementService movementService;
    @Mock
    private AuthService authService;

    @InjectMocks
    private StockTransferService transferService;

    private Warehouse whSource;
    private Warehouse whDest;
    private Product product;
    private User adminUser;

    @BeforeEach
    void setUp() {
        whSource = Warehouse.builder().warehouseId(1L).code("WH-01").name("Almacén Lima").build();
        whDest = Warehouse.builder().warehouseId(2L).code("WH-02").name("Almacén Callao").build();
        product = Product.builder().productId(10L).sku("SKU-10").name("Item 10").build();
        adminUser = User.builder().userId(1L).username("admin").build();
    }

    @Test
    @DisplayName("No debe permitir transferencias cuando el almacén origen y destino son idénticos")
    void testCannotTransferToSameWarehouse() {
        StockTransferRequest request = StockTransferRequest.builder()
                .sourceWarehouseId(1L)
                .destinationWarehouseId(1L) // Mismo almacén
                .items(List.of(new StockTransferRequest.TransferItemRequest(10L, BigDecimal.valueOf(5))))
                .build();

        assertThatThrownBy(() -> transferService.create(request))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("no pueden ser el mismo");
    }

    @Test
    @DisplayName("Debe registrar solicitud de transferencia en estado PENDING")
    void testCreateTransferPending() {
        when(warehouseRepository.findById(1L)).thenReturn(Optional.of(whSource));
        when(warehouseRepository.findById(2L)).thenReturn(Optional.of(whDest));
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(authService.getCurrentUser()).thenReturn(adminUser);
        when(transferRepository.save(any(StockTransfer.class))).thenAnswer(invocation -> {
            StockTransfer st = invocation.getArgument(0);
            st.setTransferId(99L);
            return st;
        });

        StockTransferRequest request = StockTransferRequest.builder()
                .sourceWarehouseId(1L)
                .destinationWarehouseId(2L)
                .notes("Traslado de prueba")
                .items(List.of(new StockTransferRequest.TransferItemRequest(10L, BigDecimal.valueOf(5))))
                .build();

        StockTransferDto result = transferService.create(request);

        assertThat(result).isNotNull();
        assertThat(result.getStatus()).isEqualTo(TransferStatus.PENDING);
        assertThat(result.getItems()).hasSize(1);
    }
}
