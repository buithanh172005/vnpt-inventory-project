package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.LichSuGiaoDich;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LichSuGiaoDichRepository extends JpaRepository<LichSuGiaoDich, Long> {
    List<LichSuGiaoDich> findByThietBiIdOrderByThoiGianDesc(Long thietBiId);
    List<LichSuGiaoDich> findAllByOrderByThoiGianDesc();
}