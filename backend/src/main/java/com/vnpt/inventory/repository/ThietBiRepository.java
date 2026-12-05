package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ThietBi;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ThietBiRepository extends JpaRepository<ThietBi, Long> {

    Optional<ThietBi> findFirstBySerialNumberIgnoreCase(String serialNumber);

    boolean existsByMaThietBi(String maThietBi);

    boolean existsByModelId(Long modelId);

    boolean existsByNhaCungCapId(Long nhaCungCapId);

    long countByTrangThai(String trangThai);

    List<ThietBi> findByTrangThaiIn(Collection<String> trangThai);

    @Query("select t from ThietBi t where upper(t.serialNumber) in :serials")
    List<ThietBi> findBySerialUpperIn(@Param("serials") Collection<String> serials);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from ThietBi t where t.id in :ids")
    List<ThietBi> findAllByIdForUpdate(@Param("ids") Collection<Long> ids);

    /**
     * Tim kiem co loc: toi da 4 tu khoa (khong dau, khong can dung thu tu) tren cot tu_khoa.
     * Dung gia tri "rong" thay cho null (chuoi rong, -1) de tranh loi suy luan kieu tham so cua PostgreSQL.
     */
    @Query("""
        select t from ThietBi t
        where (:t1 = '' or t.tuKhoa like :t1) and (:t2 = '' or t.tuKhoa like :t2)
          and (:t3 = '' or t.tuKhoa like :t3) and (:t4 = '' or t.tuKhoa like :t4)
          and (:trangThai = '' or t.trangThai = :trangThai)
          and (:loai = '' or t.loaiThietBi = :loai)
          and (:modelId = -1 or t.modelId = :modelId)
          and (:viTri = '' or t.viTriKho = :viTri)
          and (:baoHanhDen = false or (t.hanBaoHanh is not null and t.hanBaoHanh <= :hanDen))
        """)
    Page<ThietBi> search(@Param("t1") String t1, @Param("t2") String t2,
                         @Param("t3") String t3, @Param("t4") String t4,
                         @Param("trangThai") String trangThai,
                         @Param("loai") String loai,
                         @Param("modelId") Long modelId,
                         @Param("viTri") String viTri,
                         @Param("baoHanhDen") boolean baoHanhDen,
                         @Param("hanDen") LocalDate hanDen,
                         Pageable pageable);

    List<ThietBi> findTop500ByTuKhoaIsNull();

    /** Thiet bi trong kho cua 1 model theo nguyen tac nhap truoc - xuat truoc (FIFO). */
    @Query("select t from ThietBi t where t.trangThai = 'TRONG_KHO' and t.modelId = :modelId order by t.ngayNhap asc, t.id asc")
    List<ThietBi> fifo(@Param("modelId") Long modelId, Pageable pageable);

    @Query("select t.trangThai, count(t) from ThietBi t group by t.trangThai")
    List<Object[]> countGroupByTrangThai();

    @Query("select t.loaiThietBi, t.trangThai, count(t) from ThietBi t group by t.loaiThietBi, t.trangThai")
    List<Object[]> countGroupByLoaiAndTrangThai();

    @Query("select t.modelId, count(t) from ThietBi t where t.trangThai = :trangThai and t.modelId is not null group by t.modelId")
    List<Object[]> countByModelWithTrangThai(@Param("trangThai") String trangThai);

    @Query("select t.donViSuDung, count(t) from ThietBi t where t.trangThai = 'DA_CAP_PHAT' group by t.donViSuDung")
    List<Object[]> countDangSuDungTheoDonVi();

    @Query("select t.viTriKho, count(t) from ThietBi t where t.trangThai in ('TRONG_KHO', 'HONG') group by t.viTriKho")
    List<Object[]> countTrongKhoTheoViTri();

    @Query("select sum(t.giaNhap) from ThietBi t where t.trangThai = :trangThai")
    BigDecimal sumGiaNhapByTrangThai(@Param("trangThai") String trangThai);

    @Query("select distinct t.viTriKho from ThietBi t where t.viTriKho is not null and t.viTriKho <> '' order by t.viTriKho")
    List<String> distinctViTri();

    @Query("select distinct t.loaiThietBi from ThietBi t where t.loaiThietBi is not null order by t.loaiThietBi")
    List<String> distinctLoai();

    @Query("""
        select t from ThietBi t
        where t.hanBaoHanh is not null and t.hanBaoHanh >= :tu and t.hanBaoHanh <= :den
          and t.trangThai in ('TRONG_KHO', 'DA_CAP_PHAT', 'HONG')
        order by t.hanBaoHanh
        """)
    List<ThietBi> findBaoHanhTrongKhoang(@Param("tu") LocalDate tu, @Param("den") LocalDate den);

    @Query("""
        select count(t) from ThietBi t
        where t.hanBaoHanh is not null and t.hanBaoHanh >= :tu and t.hanBaoHanh <= :den
          and t.trangThai in ('TRONG_KHO', 'DA_CAP_PHAT', 'HONG')
        """)
    long countBaoHanhTrongKhoang(@Param("tu") LocalDate tu, @Param("den") LocalDate den);
}
