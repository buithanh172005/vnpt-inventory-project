package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietPhieuXuat;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ChiTietPhieuXuatRepository extends JpaRepository<ChiTietPhieuXuat, Long> {
    List<ChiTietPhieuXuat> findByPhieuXuatId(Long phieuXuatId);
}