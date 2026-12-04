package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "chi_tiet_phieu_thu_hoi", indexes = @Index(name = "idx_ctth_phieu", columnList = "phieu_thu_hoi_id"))
@Getter
@Setter
@NoArgsConstructor
public class ChiTietPhieuThuHoi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "phieu_thu_hoi_id")
    private Long phieuThuHoiId;

    @Column(name = "thiet_bi_id")
    private Long thietBiId;

    @Column(name = "serial_number")
    private String serialNumber;

    /** TOT / HONG */
    @Column(name = "tinh_trang")
    private String tinhTrang;

    @Column(name = "ghi_chu")
    private String ghiChu;
}
