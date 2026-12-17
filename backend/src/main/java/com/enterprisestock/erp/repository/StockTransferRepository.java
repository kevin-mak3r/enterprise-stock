package com.enterprisestock.erp.repository;

import com.enterprisestock.erp.model.entity.StockTransfer;
import com.enterprisestock.erp.model.entity.TransferStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;

@Repository
public interface StockTransferRepository extends JpaRepository<StockTransfer, Long> {
    Optional<StockTransfer> findByTransferNumber(String transferNumber);
    Page<StockTransfer> findByStatus(TransferStatus status, Pageable pageable);
    boolean existsByTransferNumber(String transferNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<StockTransfer> findLockedByTransferId(Long transferId);
}
