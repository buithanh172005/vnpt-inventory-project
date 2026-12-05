package com.vnpt.inventory.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.vnpt.inventory.common.Texts;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Thiet bi duoc quan ly theo Serial (moi thiet bi la mot ban ghi). */
@Entity
@Table(name = "thiet_bi", indexes = {
    @Index(name = "idx_thiet_bi_trang_thai", columnList = "trang_thai"),
    @Index(name = "idx_thiet_bi_model", columnList = "model_id")
})
@Getter
@Setter
@NoArgsConstructor
public class ThietBi {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ma_thiet_bi", nullable = false)
    private String maThietBi;

    @Column(name = "serial_number", unique = true, nullable = false)
    private String serialNumber;

    @Column(name = "ten_thiet_bi", nullable = false)
    private String tenThietBi;

    @Column(name = "loai_thiet_bi", nullable = false)
    private String loaiThietBi;

    @Column(name = "trang_thai", nullable = false)
    private String trangThai;

    @Column(name = "vi_tri_kho")
    private String viTriKho;

    @Column(name = "han_bao_hanh")
    private LocalDate hanBaoHanh;

    @Column(name = "nguoi_dang_giu")
    private String nguoiDangGiu;

    /** Bo phan / don vi dang su dung (khi da cap phat). */
    @Column(name = "don_vi_su_dung")
    private String donViSuDung;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();

    @Column(name = "nha_cung_cap_id")
    private Long nhaCungCapId;

    @Column(name = "model_id")
    private Long modelId;

    @Column(name = "ngay_nhap")
    private LocalDate ngayNhap;

    @Column(name = "gia_nhap", precision = 15, scale = 0)
    private BigDecimal giaNhap;

    @Column(name = "ghi_chu", length = 500)
    private String ghiChu;

    /** Tu khoa tim kiem da bo dau (serial, ma, ten, loai, vi tri, nguoi giu, don vi) - tu cap nhat khi luu. */
    @JsonIgnore
    @Column(name = "tu_khoa", length = 1000)
    private String tuKhoa;

    @PrePersist
    @PreUpdate
    public void capNhatTuKhoa() {
        String s = Texts.fold(String.join(" ", Texts.orEmpty(serialNumber), Texts.orEmpty(maThietBi),
            Texts.orEmpty(tenThietBi), Texts.orEmpty(loaiThietBi), Texts.orEmpty(viTriKho),
            Texts.orEmpty(nguoiDangGiu), Texts.orEmpty(donViSuDung)));
        this.tuKhoa = s.length() > 1000 ? s.substring(0, 1000) : s;
    }
}
