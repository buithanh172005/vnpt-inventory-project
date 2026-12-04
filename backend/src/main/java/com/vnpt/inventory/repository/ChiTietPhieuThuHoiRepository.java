package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietPhieuThuHoi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ChiTietPhieuThuHoiRepository extends JpaRepository<ChiTietPhieuThuHoi, Long> {

    List<ChiTietPhieuThuHoi> findByPhieuThuHoiId(Long phieuThuHoiId);

    @Query("select c.phieuThuHoiId, count(c) from ChiTietPhieuThuHoi c group by c.phieuThuHoiId")
    List<Object[]> countGroupByPhieu();
}
