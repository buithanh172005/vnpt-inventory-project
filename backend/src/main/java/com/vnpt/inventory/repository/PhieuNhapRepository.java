package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.PhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PhieuNhapRepository extends JpaRepository<PhieuNhap, Long> {

    boolean existsByMaPhieu(String maPhieu);

    boolean existsByNhaCungCapId(Long nhaCungCapId);
}
