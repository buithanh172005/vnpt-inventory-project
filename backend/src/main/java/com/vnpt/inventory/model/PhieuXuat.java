package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "phieu_xuat")
@Getter
@Setter
@NoArgsConstructor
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

    /** LAP_DAT_KH, THAY_THE, DU_PHONG, NOI_BO ... */
    @Column(name = "muc_dich")
    private String mucDich;

    /** Ma khach hang / so hop dong dich vu (khi xuat lap dat cho khach hang). */
    @Column(name = "khach_hang")
    private String khachHang;

    @Column(name = "yeu_cau_id")
    private Long yeuCauId;

    @Column(name = "nguoi_tao")
    private String nguoiTao;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "so_luong")
    private Integer soLuong;

    @Column(name = "trang_thai")
    private String trangThai;

    @Column(name = "ly_do_huy", length = 500)
    private String lyDoHuy;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
