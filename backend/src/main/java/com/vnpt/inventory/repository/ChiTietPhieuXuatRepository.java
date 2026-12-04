package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietPhieuXuat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ChiTietPhieuXuatRepository extends JpaRepository<ChiTietPhieuXuat, Long> {

    List<ChiTietPhieuXuat> findByPhieuXuatId(Long phieuXuatId);

    @Query("select c.phieuXuatId, count(c) from ChiTietPhieuXuat c group by c.phieuXuatId")
    List<Object[]> countGroupByPhieu();
}
