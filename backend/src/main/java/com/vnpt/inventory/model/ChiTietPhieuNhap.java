package com.vnpt.inventory.model;
import jakarta.persistence.*;

@Entity
@Table(name = "chi_tiet_phieu_nhap")
public class ChiTietPhieuNhap {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "phieu_nhap_id") private Long phieuNhapId;
    @Column(name = "thiet_bi_id") private Long thietBiId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getPhieuNhapId() { return phieuNhapId; }
    public void setPhieuNhapId(Long phieuNhapId) { this.phieuNhapId = phieuNhapId; }
    public Long getThietBiId() { return thietBiId; }
    public void setThietBiId(Long thietBiId) { this.thietBiId = thietBiId; }
}