package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "chi_tiet_phieu_xuat", indexes = @Index(name = "idx_ctpx_phieu", columnList = "phieu_xuat_id"))
@Getter
@Setter
@NoArgsConstructor
public class ChiTietPhieuXuat {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "phieu_xuat_id", nullable = false)
    private Long phieuXuatId;

    @Column(name = "thiet_bi_id", nullable = false)
    private Long thietBiId;

    @Column(name = "serial_number")
    private String serialNumber;

    public ChiTietPhieuXuat(Long phieuXuatId, Long thietBiId, String serialNumber) {
        this.phieuXuatId = phieuXuatId;
        this.thietBiId = thietBiId;
        this.serialNumber = serialNumber;
    }
}
