package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "phieu_thu_hoi")
@Getter
@Setter
@NoArgsConstructor
public class PhieuThuHoi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, name = "ma_phieu")
    private String maPhieu;

    @Column(name = "ngay_thu_hoi")
    private LocalDate ngayThuHoi;

    @Column(name = "nguoi_tra")
    private String nguoiTra;

    @Column(name = "bo_phan")
    private String boPhan;

    /** KH_HUY_DV, THAY_THE, HET_NHU_CAU, HONG ... */
    @Column(name = "ly_do")
    private String lyDo;

    @Column(name = "nguoi_tiep_nhan")
    private String nguoiTiepNhan;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "so_luong")
    private Integer soLuong;

    @Column(name = "so_luong_hong")
    private Integer soLuongHong;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
