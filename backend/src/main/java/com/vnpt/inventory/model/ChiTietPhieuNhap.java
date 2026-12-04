package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "chi_tiet_phieu_nhap", indexes = @Index(name = "idx_ctpn_phieu", columnList = "phieu_nhap_id"))
@Getter
@Setter
@NoArgsConstructor
public class ChiTietPhieuNhap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "phieu_nhap_id")
    private Long phieuNhapId;

    @Column(name = "thiet_bi_id")
    private Long thietBiId;

    /** Luu lai Serial de chung tu van doc duoc ke ca khi thiet bi bi xoa do huy phieu. */
    @Column(name = "serial_number")
    private String serialNumber;

    public ChiTietPhieuNhap(Long phieuNhapId, Long thietBiId, String serialNumber) {
        this.phieuNhapId = phieuNhapId;
        this.thietBiId = thietBiId;
        this.serialNumber = serialNumber;
    }
}
