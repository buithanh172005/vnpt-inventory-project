package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.PhieuXuLy;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PhieuXuLyRepository extends JpaRepository<PhieuXuLy, Long> {

    boolean existsByMaPhieu(String maPhieu);
}
