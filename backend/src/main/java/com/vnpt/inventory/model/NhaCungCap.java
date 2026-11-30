package com.vnpt.inventory.model;
import jakarta.persistence.*;

@Entity
@Table(name = "nha_cung_cap")
public class NhaCungCap {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "ten_ncc", nullable = false) private String tenNcc;
    @Column(name = "so_dien_thoai") private String soDienThoai;
    @Column(name = "dia_chi") private String diaChi;
    @Column(name = "email") private String email;

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTenNcc() { return tenNcc; }
    public void setTenNcc(String tenNcc) { this.tenNcc = tenNcc; }
    public String getSoDienThoai() { return soDienThoai; }
    public void setSoDienThoai(String soDienThoai) { this.soDienThoai = soDienThoai; }
    public String getDiaChi() { return diaChi; }
    public void setDiaChi(String diaChi) { this.diaChi = diaChi; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
}