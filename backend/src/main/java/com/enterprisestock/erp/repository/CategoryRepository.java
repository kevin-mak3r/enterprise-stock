package com.enterprisestock.erp.repository;

import com.enterprisestock.erp.model.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findByIsActiveOrderByCodeAsc(Integer isActive);
    Optional<Category> findByCode(String code);
    boolean existsByCode(String code);
}
