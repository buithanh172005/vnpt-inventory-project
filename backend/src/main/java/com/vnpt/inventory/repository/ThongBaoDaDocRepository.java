package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ThongBaoDaDoc;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ThongBaoDaDocRepository extends JpaRepository<ThongBaoDaDoc, Long> {

    List<ThongBaoDaDoc> findByTenDangNhapAndThongBaoIdIn(String tenDangNhap, Collection<Long> ids);

    boolean existsByThongBaoIdAndTenDangNhap(Long thongBaoId, String tenDangNhap);
}
