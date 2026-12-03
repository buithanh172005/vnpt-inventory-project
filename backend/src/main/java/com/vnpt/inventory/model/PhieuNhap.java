package com.vnpt.inventory.model;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "phieu_nhap")
public class PhieuNhap {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "ma_phieu", nullable = false) private String maPhieu;
    @Column(name = "ngay_nhap") private LocalDate ngayNhap;
    @Column(name = "nha_cung_cap_id") private Long nhaCungCapId;
    @Column(name = "nguoi_tao") private String nguoiTao;
    @Column(name = "ghi_chu") private String ghiChu;
    @Column(name = "ngay_tao") private LocalDateTime ngayTao = LocalDateTime.now();

    @Transient
    private List<Long> danhSachThietBiId;
    @Transient
    private List<ThietBi> danhSachThietBiMoi; // Dùng để hứng mảng ID từ Frontend gửi lên

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getMaPhieu() { return maPhieu; }
    public void setMaPhieu(String maPhieu) { this.maPhieu = maPhieu; }
    public LocalDate getNgayNhap() { return ngayNhap; }
    public void setNgayNhap(LocalDate ngayNhap) { this.ngayNhap = ngayNhap; }
    public Long getNhaCungCapId() { return nhaCungCapId; }
    public void setNhaCungCapId(Long nhaCungCapId) { this.nhaCungCapId = nhaCungCapId; }
    public String getNguoiTao() { return nguoiTao; }
    public void setNguoiTao(String nguoiTao) { this.nguoiTao = nguoiTao; }
    public String getGhiChu() { return ghiChu; }
    public void setGhiChu(String ghiChu) { this.ghiChu = ghiChu; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
    public List<Long> getDanhSachThietBiId() { return danhSachThietBiId; }
    public void setDanhSachThietBiId(List<Long> danhSachThietBiId) { this.danhSachThietBiId = danhSachThietBiId; }
    public List<ThietBi> getDanhSachThietBiMoi() { return danhSachThietBiMoi; }
    public void setDanhSachThietBiMoi(List<ThietBi> danhSachThietBiMoi) { this.danhSachThietBiMoi = danhSachThietBiMoi; }
}