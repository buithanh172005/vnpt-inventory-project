package com.vnpt.inventory.model;
import jakarta.persistence.*; import java.time.*; import java.util.List;
@Entity @Table(name="phieu_thu_hoi") public class PhieuThuHoi {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,unique=true,name="ma_phieu") private String maPhieu;
 @Column(name="ngay_thu_hoi") private LocalDate ngayThuHoi;
 @Column(name="nguoi_tra") private String nguoiTra;
 @Column(name="nguoi_tiep_nhan") private String nguoiTiepNhan;
 @Column(name="ghi_chu") private String ghiChu;
 @Column(name="ngay_tao") private LocalDateTime ngayTao=LocalDateTime.now();
 @Transient private List<Long> danhSachThietBiId;
 public Long getId(){return id;} public void setId(Long v){id=v;} public String getMaPhieu(){return maPhieu;} public void setMaPhieu(String v){maPhieu=v;} public LocalDate getNgayThuHoi(){return ngayThuHoi;} public void setNgayThuHoi(LocalDate v){ngayThuHoi=v;} public String getNguoiTra(){return nguoiTra;} public void setNguoiTra(String v){nguoiTra=v;} public String getNguoiTiepNhan(){return nguoiTiepNhan;} public void setNguoiTiepNhan(String v){nguoiTiepNhan=v;} public String getGhiChu(){return ghiChu;} public void setGhiChu(String v){ghiChu=v;} public LocalDateTime getNgayTao(){return ngayTao;} public void setNgayTao(LocalDateTime v){ngayTao=v;} public List<Long> getDanhSachThietBiId(){return danhSachThietBiId;} public void setDanhSachThietBiId(List<Long> v){danhSachThietBiId=v;}
}
