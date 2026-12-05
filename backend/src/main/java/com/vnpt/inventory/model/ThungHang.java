package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Thung (carton) trong lo hang - quet ma thung 1 lan la nhan toan bo thiet bi trong thung. */
@Entity
@Table(name = "thung_hang", indexes = @Index(name = "idx_thung_hang_lo", columnList = "lo_hang_id"))
@Getter
@Setter
@NoArgsConstructor
public class ThungHang {

    public static final String CHO_NHAN = "CHO_NHAN";
    public static final String DA_NHAN = "DA_NHAN";
    public static final String THIEU = "THIEU";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lo_hang_id", nullable = false)
    private Long loHangId;

    @Column(name = "ma_thung", nullable = false, unique = true, length = 80)
    private String maThung;

    @Column(name = "model_id")
    private Long modelId;

    @Column(name = "ma_model")
    private String maModel;

    @Column(name = "so_luong")
    private Integer soLuong;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;

    @Column(name = "vi_tri_xep")
    private String viTriXep;

    @Column(name = "ngay_nhan")
    private LocalDateTime ngayNhan;

    @Column(name = "nguoi_nhan")
    private String nguoiNhan;

    @Column(name = "cach_nhan")
    private String cachNhan;
}
