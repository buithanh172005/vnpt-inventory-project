package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Nhat ky moi bien dong cua thiet bi - khong sua, khong xoa (phuc vu kiem toan). */
@Entity
@Table(name = "lich_su_giao_dich", indexes = {
    @Index(name = "idx_lsgd_thiet_bi", columnList = "thiet_bi_id"),
    @Index(name = "idx_lsgd_thoi_gian", columnList = "thoi_gian")
})
@Getter
@Setter
@NoArgsConstructor
public class LichSuGiaoDich {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "thiet_bi_id")
    private Long thietBiId;

    @Column(name = "serial_number")
    private String serialNumber;

    @Column(name = "loai_giao_dich")
    private String loaiGiaoDich;

    @Column(name = "tu_trang_thai")
    private String tuTrangThai;

    @Column(name = "den_trang_thai")
    private String denTrangThai;

    @Column(name = "ma_phieu")
    private String maPhieu;

    @Column(name = "nguoi_thuc_hien")
    private String nguoiThucHien;

    @Column(name = "ghi_chu", length = 1000)
    private String ghiChu;

    @Column(name = "thoi_gian")
    private LocalDateTime thoiGian = LocalDateTime.now();
}
