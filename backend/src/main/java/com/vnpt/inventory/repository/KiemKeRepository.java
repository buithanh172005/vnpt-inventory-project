package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.KiemKe;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface KiemKeRepository extends JpaRepository<KiemKe, Long> {

    boolean existsByMaPhieu(String maPhieu);

    Optional<KiemKe> findFirstByTrangThaiOrderByNgayTaoDesc(String trangThai);
}
