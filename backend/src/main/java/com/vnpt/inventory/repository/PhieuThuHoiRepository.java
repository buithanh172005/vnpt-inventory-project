package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.PhieuThuHoi;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PhieuThuHoiRepository extends JpaRepository<PhieuThuHoi, Long> {

    boolean existsByMaPhieu(String maPhieu);
}
