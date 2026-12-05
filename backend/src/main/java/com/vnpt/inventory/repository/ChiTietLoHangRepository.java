package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietLoHang;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ChiTietLoHangRepository extends JpaRepository<ChiTietLoHang, Long> {

    List<ChiTietLoHang> findByLoHangId(Long loHangId);

    List<ChiTietLoHang> findByThungId(Long thungId);

    Optional<ChiTietLoHang> findFirstBySerialNumberAndTrangThaiIn(String serialNumber, Collection<String> trangThai);

    /** Serial dang nam trong lo hang khac chua nhap xong (chong trung giua cac lo). */
    @Query("select c.serialNumber from ChiTietLoHang c where c.serialNumber in :serials and c.trangThai in ('CHO', 'DA_NHAN')")
    List<String> findDangCho(@Param("serials") Collection<String> serials);
}
