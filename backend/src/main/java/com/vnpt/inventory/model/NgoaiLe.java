package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Ngoai le khi nhan hang tu dong - can nguoi xu ly (thieu thung, trung serial, model chua khai bao...). */
@Entity
@Table(name = "ngoai_le", indexes = @Index(name = "idx_ngoai_le_lo", columnList = "lo_hang_id"))
@Getter
@Setter
@NoArgsConstructor
public class NgoaiLe {

    public static final String MO = "MO";
    public static final String DA_XU_LY = "DA_XU_LY";
    public static final String THIEU = "THIEU";
    public static final String TRUNG_SERIAL = "TRUNG_SERIAL";
    public static final String MODEL_LA = "MODEL_LA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lo_hang_id")
    private Long loHangId;

    @Column(name = "thung_id")
    private Long thungId;

    @Column(name = "serial_number")
    private String serialNumber;

    @Column(name = "loai", nullable = false)
    private String loai;

    @Column(name = "mo_ta", length = 1000)
    private String moTa;

    @Column(name = "so_luong")
    private Integer soLuong;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;

    @Column(name = "huong_xu_ly")
    private String huongXuLy;

    @Column(name = "ghi_chu_xu_ly", length = 1000)
    private String ghiChuXuLy;

    @Column(name = "nguoi_xu_ly")
    private String nguoiXuLy;

    @Column(name = "ngay_xu_ly")
    private LocalDateTime ngayXuLy;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
