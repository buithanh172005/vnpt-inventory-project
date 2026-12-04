package com.vnpt.inventory.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "tai_khoan")
@Getter
@Setter
@NoArgsConstructor
public class TaiKhoan {

    public static final String ADMIN = "ADMIN";
    public static final String MANAGER = "MANAGER";
    public static final String WAREHOUSE = "WAREHOUSE";
    public static final String TECHNICIAN = "TECHNICIAN";
    public static final List<String> VAI_TRO = List.of(ADMIN, MANAGER, WAREHOUSE, TECHNICIAN);
    public static final Map<String, String> TEN_VAI_TRO = Map.of(
        ADMIN, "Quản trị hệ thống",
        MANAGER, "Trưởng kho",
        WAREHOUSE, "Thủ kho",
        TECHNICIAN, "Kỹ thuật viên");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String tenDangNhap;

    @JsonIgnore
    @Column(nullable = false, length = 100)
    private String matKhau;

    @Column(nullable = false, length = 30)
    private String vaiTro;

    @Column(nullable = false)
    private Boolean kichHoat = true;

    @Column(nullable = false)
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Column(name = "ho_ten")
    private String hoTen;

    @Column(name = "email")
    private String email;

    @Column(name = "so_dien_thoai")
    private String soDienThoai;

    @Column(name = "bo_phan")
    private String boPhan;

    @Column(name = "lan_dang_nhap_cuoi")
    private LocalDateTime lanDangNhapCuoi;

    @Column(name = "so_lan_sai")
    private Integer soLanSai;

    @Column(name = "khoa_den")
    private LocalDateTime khoaDen;

    public String tenHienThi() {
        return hoTen == null || hoTen.isBlank() ? tenDangNhap : hoTen;
    }
}
