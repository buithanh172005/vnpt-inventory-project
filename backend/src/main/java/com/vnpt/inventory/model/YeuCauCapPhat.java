package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Yeu cau cap phat thiet bi do ky thuat vien / don vi lap.
 * Luong: CHO_DUYET -> (truong kho) DA_DUYET / TU_CHOI -> (thu kho xuat) DA_XUAT.
 */
@Entity
@Table(name = "yeu_cau_cap_phat")
@Getter
@Setter
@NoArgsConstructor
public class YeuCauCapPhat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_yeu_cau", nullable = false, unique = true)
    private String maYeuCau;

    @Column(name = "nguoi_yeu_cau", nullable = false)
    private String nguoiYeuCau;

    @Column(name = "ho_ten_nguoi_yeu_cau")
    private String hoTenNguoiYeuCau;

    @Column(name = "bo_phan")
    private String boPhan;

    @Column(name = "muc_dich")
    private String mucDich;

    @Column(name = "khach_hang")
    private String khachHang;

    @Column(name = "ngay_can")
    private LocalDate ngayCan;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;

    @Column(name = "nguoi_duyet")
    private String nguoiDuyet;

    @Column(name = "ngay_duyet")
    private LocalDateTime ngayDuyet;

    @Column(name = "ghi_chu_duyet", length = 500)
    private String ghiChuDuyet;

    @Column(name = "phieu_xuat_id")
    private Long phieuXuatId;

    /** Ma don tu he thong ben ngoai (vd: ma don lap dat) - chong tao trung khi he thong gui lai. */
    @Column(name = "ma_tham_chieu", length = 80)
    private String maThamChieu;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
