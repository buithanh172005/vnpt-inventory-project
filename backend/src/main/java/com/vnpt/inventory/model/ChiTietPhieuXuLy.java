package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "chi_tiet_phieu_xu_ly", indexes = @Index(name = "idx_ctxl_phieu", columnList = "phieu_xu_ly_id"))
@Getter
@Setter
@NoArgsConstructor
public class ChiTietPhieuXuLy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "phieu_xu_ly_id")
    private Long phieuXuLyId;

    @Column(name = "thiet_bi_id")
    private Long thietBiId;

    @Column(name = "serial_number")
    private String serialNumber;

    /** Trang thai truoc va sau xu ly. */
    @Column(name = "tu_trang_thai")
    private String tuTrangThai;

    @Column(name = "den_trang_thai")
    private String denTrangThai;

    @Column(name = "ghi_chu")
    private String ghiChu;
}
