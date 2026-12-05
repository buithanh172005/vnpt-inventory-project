package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ThungHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ThungHangRepository extends JpaRepository<ThungHang, Long> {

    Optional<ThungHang> findFirstByMaThungIgnoreCase(String maThung);

    List<ThungHang> findByLoHangIdOrderByIdAsc(Long loHangId);
}
