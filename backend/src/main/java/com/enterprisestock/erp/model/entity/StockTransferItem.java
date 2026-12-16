package com.enterprisestock.erp.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "STOCK_TRANSFER_ITEMS")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockTransferItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "transfer_item_id")
    private Long transferItemId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "transfer_id", nullable = false)
    private StockTransfer stockTransfer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "quantity_requested", nullable = false, precision = 12, scale = 4)
    private BigDecimal quantityRequested;

    @Column(name = "quantity_sent", nullable = false, precision = 12, scale = 4)
    @Builder.Default
    private BigDecimal quantitySent = BigDecimal.ZERO;

    @Column(name = "quantity_received", nullable = false, precision = 12, scale = 4)
    @Builder.Default
    private BigDecimal quantityReceived = BigDecimal.ZERO;
}
