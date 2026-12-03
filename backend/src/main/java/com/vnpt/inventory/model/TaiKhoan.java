package com.vnpt.inventory.model;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="tai_khoan")
public class TaiKhoan {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,unique=true,length=80) private String tenDangNhap;
 @Column(nullable=false,length=100) private String matKhau;
 @Column(nullable=false,length=30) private String vaiTro;
 @Column(nullable=false) private Boolean kichHoat=true;
 @Column(nullable=false) private LocalDateTime ngayTao=LocalDateTime.now();
 public Long getId(){return id;} public void setId(Long v){id=v;}
 public String getTenDangNhap(){return tenDangNhap;} public void setTenDangNhap(String v){tenDangNhap=v;}
 public String getMatKhau(){return matKhau;} public void setMatKhau(String v){matKhau=v;}
 public String getVaiTro(){return vaiTro;} public void setVaiTro(String v){vaiTro=v;}
 public Boolean getKichHoat(){return kichHoat;} public void setKichHoat(Boolean v){kichHoat=v;}
 public LocalDateTime getNgayTao(){return ngayTao;} public void setNgayTao(LocalDateTime v){ngayTao=v;}
}
