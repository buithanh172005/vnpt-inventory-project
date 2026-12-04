package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Phieu xu ly thiet bi: bao hong, gui bao hanh/sua chua, nhan bao hanh ve, thanh ly.
 */
@Entity
@Table(name = "phieu_xu_ly")
@Getter
@Setter
@NoArgsConstructor
public class PhieuXuLy {

    public static final String BAO_HONG = "BAO_HONG";
    public static final String GUI_BAO_HANH = "GUI_BAO_HANH";
    public static final String NHAN_BAO_HANH = "NHAN_BAO_HANH";
    public static final String THANH_LY = "THANH_LY";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_phieu", nullable = false, unique = true)
    private String maPhieu;

    @Column(name = "loai", nullable = false)
    private String loai;

    @Column(name = "ngay_xu_ly")
    private LocalDate ngayXuLy;

    /** Hang / trung tam bao hanh / don vi thu mua thanh ly. */
    @Column(name = "doi_tac")
    private String doiTac;

    @Column(name = "so_bien_ban")
    private String soBienBan;

    @Column(name = "nguoi_tao")
    private String nguoiTao;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "so_luong")
    private Integer soLuong;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
