package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.PhieuXuat;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PhieuXuatRepository extends JpaRepository<PhieuXuat, Long> {

    boolean existsByMaPhieu(String maPhieu);
}
