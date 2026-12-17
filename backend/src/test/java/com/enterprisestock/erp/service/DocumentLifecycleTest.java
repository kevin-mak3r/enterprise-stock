package com.enterprisestock.erp.service;

import com.enterprisestock.erp.exception.BusinessException;
import com.enterprisestock.erp.model.dto.*;
import com.enterprisestock.erp.model.entity.*;
import com.enterprisestock.erp.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static java.math.BigDecimal.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DocumentLifecycleTest {
    @Mock PurchaseOrderRepository orders;
    @Mock StockTransferRepository transfers;
    @Mock InventoryMovementService movements;
    @Mock GoodsReceiptRepository receipts;
    @Mock AuthService auth;
    @InjectMocks PurchaseOrderService purchases;
    @InjectMocks StockTransferService shipping;

    private PurchaseOrder order(OrderStatus status) {
        Product product = Product.builder().productId(8L).sku("SKU").build();
        var line = PurchaseOrderItem.builder().poItemId(9L).product(product)
                .quantityOrdered(TEN).quantityReceived(ZERO).unitPrice(ONE).build();
        var po = PurchaseOrder.builder().poId(3L).poNumber("PO-3").status(status)
                .supplier(new Supplier()).targetWarehouse(Warehouse.builder().warehouseId(2L).build())
                .items(List.of(line)).build();
        when(orders.findLockedByPoId(3L)).thenReturn(Optional.of(po));
        return po;
    }

    private ReceivePoRequest receive(BigDecimal qty) {
        return ReceivePoRequest.builder().items(List.of(
                new ReceivePoRequest.ReceiveItemRequest(9L, qty))).build();
    }

    @Test void onlyApprovesOnce() {
        var po = order(OrderStatus.PENDING);
        when(orders.save(po)).thenReturn(po);
        assertEquals(OrderStatus.APPROVED, purchases.approve(3L).getStatus());
        assertThrows(BusinessException.class, () -> purchases.approve(3L));
        verify(orders).save(po);
    }

    @Test void partialThenFullReceipt() {
        var po = order(OrderStatus.APPROVED);
        when(auth.getCurrentUser()).thenReturn(new User());
        when(orders.save(po)).thenReturn(po);
        assertEquals(OrderStatus.PARTIALLY_RECEIVED, purchases.receiveGoods(3L, receive(ONE)).getStatus());
        assertEquals(OrderStatus.RECEIVED, purchases.receiveGoods(3L, receive(TEN.subtract(ONE))).getStatus());
        assertThrows(BusinessException.class, () -> purchases.receiveGoods(3L, receive(ONE)));
        verify(movements, times(2)).processMovementWithUser(any(), any());
    }

    @Test void rejectsOverReceipt() {
        order(OrderStatus.APPROVED);
        assertThrows(BusinessException.class, () -> purchases.receiveGoods(3L, receive(TEN.add(ONE))));
        verifyNoInteractions(movements, receipts);
    }

    @ParameterizedTest @EnumSource(value = TransferStatus.class, names = {"COMPLETED", "CANCELLED"})
    void closedTransferCannotMoveStock(TransferStatus status) {
        when(transfers.findLockedByTransferId(1L)).thenReturn(Optional.of(
                StockTransfer.builder().status(status).build()));
        assertThrows(BusinessException.class, () -> shipping.completeTransfer(1L));
        verifyNoInteractions(movements);
    }

    @Test void transfersCostAndQuantitiesTogether() {
        var line = StockTransferItem.builder().product(Product.builder().productId(1L).build())
                .quantityRequested(TEN).build();
        var tr = StockTransfer.builder().transferId(1L).status(TransferStatus.PENDING)
                .sourceWarehouse(Warehouse.builder().warehouseId(1L).build())
                .destinationWarehouse(Warehouse.builder().warehouseId(2L).build())
                .items(List.of(line)).build();
        when(transfers.findLockedByTransferId(1L)).thenReturn(Optional.of(tr));
        when(transfers.save(tr)).thenReturn(tr);
        when(movements.processMovementWithUser(any(), any())).thenReturn(
                InventoryMovementDto.builder().unitCost(new BigDecimal("12.50")).build());
        assertEquals(TransferStatus.COMPLETED, shipping.completeTransfer(1L).getStatus());
        var args = ArgumentCaptor.forClass(InventoryMovementRequest.class);
        verify(movements, times(2)).processMovementWithUser(args.capture(), any());
        assertEquals(new BigDecimal("12.50"), args.getValue().getUnitCost());
        assertEquals(TEN, line.getQuantitySent());
        assertEquals(TEN, line.getQuantityReceived());
    }
}
