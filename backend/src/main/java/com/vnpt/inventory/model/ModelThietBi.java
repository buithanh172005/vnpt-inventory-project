package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Danh muc model thiet bi (vi du: ONT ZTE F670L). Khai bao 1 lan, khi nhap kho chi can chon model
 * va quet Serial - he thong tu dien ten, loai, han bao hanh, don gia.
 */
@Entity
@Table(name = "model_thiet_bi")
@Getter
@Setter
@NoArgsConstructor
public class ModelThietBi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_model", nullable = false, unique = true, length = 60)
    private String maModel;

    @Column(name = "ten_model", nullable = false)
    private String tenModel;

    @Column(name = "loai_thiet_bi", nullable = false)
    private String loaiThietBi;

    @Column(name = "hang_san_xuat")
    private String hangSanXuat;

    @Column(name = "so_thang_bao_hanh")
    private Integer soThangBaoHanh;

    /** Muc ton toi thieu - duoi muc nay he thong tu canh bao. */
    @Column(name = "ton_toi_thieu")
    private Integer tonToiThieu;

    @Column(name = "don_gia", precision = 15, scale = 0)
    private BigDecimal donGia;

    @Column(name = "don_vi_tinh")
    private String donViTinh;

    @Column(name = "mo_ta", length = 500)
    private String moTa;

    @Column(name = "kich_hoat")
    private Boolean kichHoat = true;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
