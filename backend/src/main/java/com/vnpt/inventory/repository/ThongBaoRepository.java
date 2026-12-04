package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ThongBao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ThongBaoRepository extends JpaRepository<ThongBao, Long> {

    boolean existsByKhoaTrung(String khoaTrung);

    List<ThongBao> findTop300ByOrderByNgayTaoDescIdDesc();
}
