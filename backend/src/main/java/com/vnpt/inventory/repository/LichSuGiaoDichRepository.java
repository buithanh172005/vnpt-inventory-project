package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.LichSuGiaoDich;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface LichSuGiaoDichRepository extends JpaRepository<LichSuGiaoDich, Long> {

    List<LichSuGiaoDich> findByThietBiIdOrderByThoiGianDescIdDesc(Long thietBiId);

    Optional<LichSuGiaoDich> findFirstByThietBiIdOrderByThoiGianDescIdDesc(Long thietBiId);

    long countByThietBiIdAndLoaiGiaoDichNotIn(Long thietBiId, Collection<String> loai);

    List<LichSuGiaoDich> findTop10ByOrderByThoiGianDescIdDesc();

    @Query("""
        select l from LichSuGiaoDich l
        where (:q = '' or lower(coalesce(l.serialNumber, '')) like :q or lower(coalesce(l.maPhieu, '')) like :q
               or lower(coalesce(l.nguoiThucHien, '')) like :q or lower(coalesce(l.ghiChu, '')) like :q)
          and (:loai = '' or l.loaiGiaoDich = :loai)
          and l.thoiGian >= :tu and l.thoiGian <= :den
        """)
    Page<LichSuGiaoDich> search(@Param("q") String q,
                                @Param("loai") String loai,
                                @Param("tu") LocalDateTime tu,
                                @Param("den") LocalDateTime den,
                                Pageable pageable);

    @Query("select l from LichSuGiaoDich l where l.thoiGian <= :den order by l.thietBiId, l.thoiGian, l.id")
    List<LichSuGiaoDich> findAllDenThoiDiem(@Param("den") LocalDateTime den);

    @Query("select l.loaiGiaoDich, l.denTrangThai, l.thoiGian from LichSuGiaoDich l where l.thoiGian >= :tu")
    List<Object[]> findLoaiVaThoiGianTu(@Param("tu") LocalDateTime tu);
}
