package com.vnpt.inventory.model;

import jakarta.persistence.*;

@Entity
@Table(name = "chi_tiet_phieu_xuat")
public class ChiTietPhieuXuat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "phieu_xuat_id", nullable = false)
    private Long phieuXuatId;

    @Column(name = "thiet_bi_id", nullable = false)
    private Long thietBiId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getPhieuXuatId() { return phieuXuatId; }
    public void setPhieuXuatId(Long v) { phieuXuatId = v; }
    public Long getThietBiId() { return thietBiId; }
    public void setThietBiId(Long v) { thietBiId = v; }
}