package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "chi_tiet_kiem_ke", indexes = @Index(name = "idx_ctkk_kk", columnList = "kiem_ke_id"))
@Getter
@Setter
@NoArgsConstructor
public class ChiTietKiemKe {

    /** Thiet bi co trong so sach va da quet thay. */
    public static final String KHOP = "KHOP";
    /** Co trong so sach nhung khong quet thay. */
    public static final String THIEU = "THIEU";
    /** Quet thay nhung khong co trong so sach cua pham vi kiem ke. */
    public static final String THUA = "THUA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "kiem_ke_id", nullable = false)
    private Long kiemKeId;

    @Column(name = "serial_number", nullable = false)
    private String serialNumber;

    @Column(name = "thiet_bi_id")
    private Long thietBiId;

    @Column(name = "ket_qua", nullable = false)
    private String ketQua;

    /** Ghi chu cho truong hop THUA (vd: thiet bi dang o trang thai Da cap phat). */
    @Column(name = "ghi_chu")
    private String ghiChu;

    @Column(name = "thoi_gian_quet")
    private LocalDateTime thoiGianQuet;
}
