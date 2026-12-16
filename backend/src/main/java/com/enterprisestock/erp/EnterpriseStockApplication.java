package com.enterprisestock.erp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * EnterpriseStock ERP — Aplicación Principal
 * Sistema de Gestión Empresarial de Inventarios y Logística.
 */
@SpringBootApplication
@EnableTransactionManagement
@EnableJpaAuditing
public class EnterpriseStockApplication {

    public static void main(String[] args) {
        SpringApplication.run(EnterpriseStockApplication.class, args);
    }
}
