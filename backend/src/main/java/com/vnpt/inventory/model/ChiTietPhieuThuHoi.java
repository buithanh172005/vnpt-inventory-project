package com.vnpt.inventory.model;
import jakarta.persistence.*;
@Entity @Table(name="chi_tiet_phieu_thu_hoi") public class ChiTietPhieuThuHoi { @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id; @Column(name="phieu_thu_hoi_id") private Long phieuThuHoiId; @Column(name="thiet_bi_id") private Long thietBiId; public Long getId(){return id;} public void setId(Long v){id=v;} public Long getPhieuThuHoiId(){return phieuThuHoiId;} public void setPhieuThuHoiId(Long v){phieuThuHoiId=v;} public Long getThietBiId(){return thietBiId;} public void setThietBiId(Long v){thietBiId=v;} }
