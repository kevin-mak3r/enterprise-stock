package com.enterprisestock.erp.repository;

import com.enterprisestock.erp.model.entity.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {
    List<Warehouse> findByIsActiveOrderByNameAsc(Integer isActive);
    Optional<Warehouse> findByCode(String code);
    boolean existsByCode(String code);
}
