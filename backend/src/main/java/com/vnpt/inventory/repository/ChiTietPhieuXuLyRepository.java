package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietPhieuXuLy;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChiTietPhieuXuLyRepository extends JpaRepository<ChiTietPhieuXuLy, Long> {

    List<ChiTietPhieuXuLy> findByPhieuXuLyId(Long phieuXuLyId);
}
