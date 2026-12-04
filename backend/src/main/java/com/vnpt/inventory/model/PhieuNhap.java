package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "phieu_nhap")
@Getter
@Setter
@NoArgsConstructor
public class PhieuNhap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_phieu", nullable = false)
    private String maPhieu;

    @Column(name = "ngay_nhap")
    private LocalDate ngayNhap;

    @Column(name = "nha_cung_cap_id")
    private Long nhaCungCapId;

    /** So hoa don / so hop dong mua hang. */
    @Column(name = "so_chung_tu")
    private String soChungTu;

    @Column(name = "nguoi_tao")
    private String nguoiTao;

    @Column(name = "nguoi_giao")
    private String nguoiGiao;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "so_luong")
    private Integer soLuong;

    @Column(name = "tong_gia_tri", precision = 18, scale = 0)
    private BigDecimal tongGiaTri;

    @Column(name = "trang_thai")
    private String trangThai;

    @Column(name = "ly_do_huy", length = 500)
    private String lyDoHuy;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
