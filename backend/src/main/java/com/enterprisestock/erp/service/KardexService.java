package com.enterprisestock.erp.service;

import com.enterprisestock.erp.model.dto.KardexReportItemDto;
import com.enterprisestock.erp.model.dto.PageResponse;
import com.enterprisestock.erp.model.entity.InventoryMovement;
import com.enterprisestock.erp.model.entity.MovementType;
import com.enterprisestock.erp.repository.InventoryMovementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class KardexService {

    private final InventoryMovementRepository movementRepository;

    @Transactional(readOnly = true)
    public PageResponse<KardexReportItemDto> getKardexReport(
            Long productId,
            Long warehouseId,
            MovementType movementType,
            LocalDateTime startDate,
            LocalDateTime endDate,
            Pageable pageable
    ) {
        Page<InventoryMovement> page = movementRepository.searchKardex(
                productId, warehouseId, movementType, startDate, endDate, pageable
        );
        return PageResponse.of(page.map(this::toKardexItemDto));
    }

    public KardexReportItemDto toKardexItemDto(InventoryMovement m) {
        BigDecimal qtyIn = BigDecimal.ZERO;
        BigDecimal qtyOut = BigDecimal.ZERO;

        if (m.getMovementType() == MovementType.IN_PURCHASE ||
            m.getMovementType() == MovementType.TRANSFER_IN ||
            m.getMovementType() == MovementType.ADJUST_IN) {
            qtyIn = m.getQuantity();
        } else {
            qtyOut = m.getQuantity();
        }

        return KardexReportItemDto.builder()
                .movementId(m.getMovementId())
                .movementNumber(m.getMovementNumber())
                .movementDate(m.getCreatedAt())
                .productId(m.getProduct().getProductId())
                .sku(m.getProduct().getSku())
                .productName(m.getProduct().getName())
                .categoryName(m.getProduct().getCategory() != null ? m.getProduct().getCategory().getName() : "")
                .warehouseId(m.getWarehouse().getWarehouseId())
                .warehouseName(m.getWarehouse().getName())
                .movementType(m.getMovementType())
                .qtyIn(qtyIn)
                .qtyOut(qtyOut)
                .unitCost(m.getUnitCost())
                .totalCost(m.getTotalCost())
                .previousBalance(m.getPreviousBalance())
                .newBalance(m.getNewBalance())
                .referenceType(m.getReferenceType())
                .referenceId(m.getReferenceId())
                .operatorUser(m.getUser() != null ? m.getUser().getUsername() : "SISTEMA")
                .notes(m.getNotes())
                .build();
    }
}
