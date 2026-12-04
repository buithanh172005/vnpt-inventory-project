package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietPhieuNhap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ChiTietPhieuNhapRepository extends JpaRepository<ChiTietPhieuNhap, Long> {

    List<ChiTietPhieuNhap> findByPhieuNhapId(Long phieuNhapId);

    @Query("select c.phieuNhapId, count(c) from ChiTietPhieuNhap c group by c.phieuNhapId")
    List<Object[]> countGroupByPhieu();
}
