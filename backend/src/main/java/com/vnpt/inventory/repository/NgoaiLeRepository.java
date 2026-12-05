package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.NgoaiLe;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NgoaiLeRepository extends JpaRepository<NgoaiLe, Long> {

    List<NgoaiLe> findByLoHangIdOrderByIdAsc(Long loHangId);

    List<NgoaiLe> findByTrangThaiOrderByNgayTaoDesc(String trangThai);

    long countByTrangThai(String trangThai);

    long countByLoHangIdAndTrangThai(Long loHangId, String trangThai);

    List<NgoaiLe> findByThungIdAndLoaiAndTrangThai(Long thungId, String loai, String trangThai);
}
