package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietKiemKe;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChiTietKiemKeRepository extends JpaRepository<ChiTietKiemKe, Long> {

    List<ChiTietKiemKe> findByKiemKeIdOrderByThoiGianQuetDesc(Long kiemKeId);

    boolean existsByKiemKeIdAndSerialNumber(Long kiemKeId, String serialNumber);
}
