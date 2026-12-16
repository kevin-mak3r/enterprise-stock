package com.enterprisestock.erp.repository;

import com.enterprisestock.erp.model.entity.GoodsReceipt;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GoodsReceiptRepository extends JpaRepository<GoodsReceipt, Long> {
    Optional<GoodsReceipt> findByReceiptNumber(String receiptNumber);
    Page<GoodsReceipt> findByPurchaseOrderPoId(Long poId, Pageable pageable);
}
