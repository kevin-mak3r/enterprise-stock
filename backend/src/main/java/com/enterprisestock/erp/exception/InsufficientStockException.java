package com.enterprisestock.erp.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;
import java.math.BigDecimal;

@ResponseStatus(HttpStatus.CONFLICT)
public class InsufficientStockException extends BusinessException {

    public InsufficientStockException(String sku, String warehouseName, BigDecimal available, BigDecimal requested) {
        super("INSUFFICIENT_STOCK", String.format(
            "Stock insuficiente para el producto '%s' en el almacén '%s'. Disponible: %s, Solicitado: %s",
            sku, warehouseName, available, requested
        ));
    }

    public InsufficientStockException(String message) {
        super("INSUFFICIENT_STOCK", message);
    }
}
