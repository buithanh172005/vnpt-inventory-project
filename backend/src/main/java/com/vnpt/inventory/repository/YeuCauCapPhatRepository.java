package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.YeuCauCapPhat;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface YeuCauCapPhatRepository extends JpaRepository<YeuCauCapPhat, Long> {

    boolean existsByMaYeuCau(String maYeuCau);

    java.util.Optional<YeuCauCapPhat> findFirstByMaThamChieu(String maThamChieu);

    List<YeuCauCapPhat> findByNguoiYeuCauOrderByNgayTaoDesc(String nguoiYeuCau);

    long countByTrangThai(String trangThai);

    long countByTrangThaiAndNgayTaoBefore(String trangThai, LocalDateTime truoc);
}
