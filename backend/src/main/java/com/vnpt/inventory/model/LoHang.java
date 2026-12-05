package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Lo hang du kien nhap kho, do he thong ben ngoai (nha may / nha cung cap) gui sang qua API (ASN - Advance Shipping Notice).
 * Trang thai: CHO_NHAN -> DANG_NHAN (da quet mot phan thung) -> DA_NHAP / CO_NGOAI_LE; DA_HUY.
 */
@Entity
@Table(name = "lo_hang")
@Getter
@Setter
@NoArgsConstructor
public class LoHang {

    public static final String CHO_NHAN = "CHO_NHAN";
    public static final String DANG_NHAN = "DANG_NHAN";
    public static final String DA_NHAP = "DA_NHAP";
    public static final String CO_NGOAI_LE = "CO_NGOAI_LE";
    public static final String DA_HUY = "DA_HUY";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_lo", nullable = false, unique = true, length = 80)
    private String maLo;

    @Column(name = "nguon")
    private String nguon;

    @Column(name = "he_thong_nguon")
    private String heThongNguon;

    @Column(name = "so_don_hang")
    private String soDonHang;

    @Column(name = "nha_cung_cap_id")
    private Long nhaCungCapId;

    @Column(name = "ngay_du_kien")
    private LocalDate ngayDuKien;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;

    @Column(name = "tong_thung")
    private Integer tongThung;

    @Column(name = "tong_serial")
    private Integer tongSerial;

    @Column(name = "so_da_nhan")
    private Integer soDaNhan;

    @Column(name = "phieu_nhap_id")
    private Long phieuNhapId;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "ngay_den")
    private LocalDateTime ngayDen;

    @Column(name = "ngay_hoan_tat")
    private LocalDateTime ngayHoanTat;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
