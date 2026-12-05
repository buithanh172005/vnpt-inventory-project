package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.LoHang;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.Optional;

public interface LoHangRepository extends JpaRepository<LoHang, Long> {

    Optional<LoHang> findFirstByMaLo(String maLo);

    long countByTrangThaiIn(Collection<String> trangThai);
}
