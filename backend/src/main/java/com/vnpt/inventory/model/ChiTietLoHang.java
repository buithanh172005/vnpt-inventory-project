package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Tung serial trong lo hang (theo thong bao giao hang). */
@Entity
@Table(name = "chi_tiet_lo_hang", indexes = @Index(name = "idx_chi_tiet_lo_hang_lo", columnList = "lo_hang_id"))
@Getter
@Setter
@NoArgsConstructor
public class ChiTietLoHang {

    public static final String CHO = "CHO";
    public static final String DA_NHAN = "DA_NHAN";
    public static final String DA_NHAP = "DA_NHAP";
    public static final String LOI = "LOI";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lo_hang_id", nullable = false)
    private Long loHangId;

    @Column(name = "thung_id")
    private Long thungId;

    @Column(name = "serial_number", nullable = false)
    private String serialNumber;

    @Column(name = "model_id")
    private Long modelId;

    @Column(name = "ma_model")
    private String maModel;

    @Column(name = "don_gia", precision = 15, scale = 0)
    private BigDecimal donGia;

    @Column(name = "ngay_san_xuat")
    private LocalDate ngaySanXuat;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;

    @Column(name = "thiet_bi_id")
    private Long thietBiId;
}
