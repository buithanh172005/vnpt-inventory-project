package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/** Dot kiem ke: quet Serial thuc te tren ke, he thong tu doi chieu thua / thieu so voi so sach. */
@Entity
@Table(name = "kiem_ke")
@Getter
@Setter
@NoArgsConstructor
public class KiemKe {

    public static final String DANG_KIEM = "DANG_KIEM";
    public static final String HOAN_THANH = "HOAN_THANH";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_phieu", nullable = false, unique = true)
    private String maPhieu;

    @Column(name = "ngay_kiem_ke")
    private LocalDate ngayKiemKe;

    /** Vi tri kho duoc kiem ke; null = toan bo kho. */
    @Column(name = "pham_vi")
    private String phamVi;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;

    @Column(name = "nguoi_tao")
    private String nguoiTao;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "so_luong_so_sach")
    private Integer soLuongSoSach;

    @Column(name = "so_luong_khop")
    private Integer soLuongKhop;

    @Column(name = "so_luong_thieu")
    private Integer soLuongThieu;

    @Column(name = "so_luong_thua")
    private Integer soLuongThua;

    @Column(name = "ngay_hoan_thanh")
    private LocalDateTime ngayHoanThanh;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
