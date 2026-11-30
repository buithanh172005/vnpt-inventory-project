package com.vnpt.inventory.model;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "thiet_bi")
public class ThietBi {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "ma_thiet_bi", nullable = false) private String maThietBi;
    @Column(name = "serial_number", unique = true, nullable = false) private String serialNumber;
    @Column(name = "ten_thiet_bi", nullable = false) private String tenThietBi;
    @Column(name = "loai_thiet_bi", nullable = false) private String loaiThietBi;
    @Column(name = "trang_thai", nullable = false) private String trangThai;
    @Column(name = "vi_tri_kho") private String viTriKho;
    @Column(name = "han_bao_hanh") private LocalDate hanBaoHanh;
    @Column(name = "nguoi_dang_giu") private String nguoiDangGiu;
    @Column(name = "ngay_tao") private LocalDateTime ngayTao = LocalDateTime.now();
    @Column(name = "nha_cung_cap_id") private Long nhaCungCapId;

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getMaThietBi() { return maThietBi; }
    public void setMaThietBi(String maThietBi) { this.maThietBi = maThietBi; }
    public String getSerialNumber() { return serialNumber; }
    public void setSerialNumber(String serialNumber) { this.serialNumber = serialNumber; }
    public String getTenThietBi() { return tenThietBi; }
    public void setTenThietBi(String tenThietBi) { this.tenThietBi = tenThietBi; }
    public String getLoaiThietBi() { return loaiThietBi; }
    public void setLoaiThietBi(String loaiThietBi) { this.loaiThietBi = loaiThietBi; }
    public String getTrangThai() { return trangThai; }
    public void setTrangThai(String trangThai) { this.trangThai = trangThai; }
    public String getViTriKho() { return viTriKho; }
    public void setViTriKho(String viTriKho) { this.viTriKho = viTriKho; }
    public LocalDate getHanBaoHanh() { return hanBaoHanh; }
    public void setHanBaoHanh(LocalDate hanBaoHanh) { this.hanBaoHanh = hanBaoHanh; }
    public String getNguoiDangGiu() { return nguoiDangGiu; }
    public void setNguoiDangGiu(String nguoiDangGiu) { this.nguoiDangGiu = nguoiDangGiu; }
    public LocalDateTime getNgayTao() { return ngayTao; }
    public void setNgayTao(LocalDateTime ngayTao) { this.ngayTao = ngayTao; }
    public Long getNhaCungCapId() { return nhaCungCapId; }
    public void setNhaCungCapId(Long nhaCungCapId) { this.nhaCungCapId = nhaCungCapId; }
}