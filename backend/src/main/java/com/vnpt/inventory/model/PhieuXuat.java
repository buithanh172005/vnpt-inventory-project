package com.vnpt.inventory.model;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "phieu_xuat")
public class PhieuXuat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_phieu", nullable = false, unique = true)
    private String maPhieu;

    @Column(name = "ngay_xuat")
    private LocalDate ngayXuat;

    @Column(name = "nguoi_nhan")
    private String nguoiNhan;

    @Column(name = "bo_phan")
    private String boPhan;

    @Column(name = "muc_dich")
    private String mucDich;

    @Column(name = "nguoi_tao")
    private String nguoiTao;

    @Column(name = "ghi_chu")
    private String ghiChu;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Transient
    private java.util.List<Long> danhSachThietBiId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getMaPhieu() { return maPhieu; }
    public void setMaPhieu(String v) { maPhieu = v; }
    public LocalDate getNgayXuat() { return ngayXuat; }
    public void setNgayXuat(LocalDate v) { ngayXuat = v; }
    public String getNguoiNhan() { return nguoiNhan; }
    public void setNguoiNhan(String v) { nguoiNhan = v; }
    public String getBoPhan() { return boPhan; }
    public void setBoPhan(String v) { boPhan = v; }
    public String getMucDich() { return mucDich; }
    public void setMucDich(String v) { mucDich = v; }
    public String getNguoiTao() { return nguoiTao; }
    public void setNguoiTao(String v) { nguoiTao = v; }
    public String getGhiChu() { return ghiChu; }
    public void setGhiChu(String v) { ghiChu = v; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime v) { ngayTao = v; }
    public java.util.List<Long> getDanhSachThietBiId() { return danhSachThietBiId; }
    public void setDanhSachThietBiId(java.util.List<Long> v) { danhSachThietBiId = v; }
}