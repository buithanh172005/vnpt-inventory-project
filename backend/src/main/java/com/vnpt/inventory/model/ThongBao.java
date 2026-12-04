package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Thong bao trong ung dung (chuong thong bao). Gui theo vai tro (vaiTroNhan) hoac theo nguoi cu the (nguoiNhan).
 */
@Entity
@Table(name = "thong_bao", indexes = @Index(name = "idx_thong_bao_ngay", columnList = "ngay_tao"))
@Getter
@Setter
@NoArgsConstructor
public class ThongBao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** BAO_HANH, TON_KHO, THIET_BI_HONG, YEU_CAU, CHUNG_TU, HE_THONG */
    @Column(name = "loai", nullable = false)
    private String loai;

    /** INFO, SUCCESS, WARNING, ERROR */
    @Column(name = "muc_do", nullable = false)
    private String mucDo;

    @Column(name = "tieu_de", nullable = false)
    private String tieuDe;

    @Column(name = "noi_dung", length = 1000)
    private String noiDung;

    /** Danh sach vai tro, phan cach dau phay. Null = moi nguoi. */
    @Column(name = "vai_tro_nhan")
    private String vaiTroNhan;

    /** Ten dang nhap nguoi nhan cu the (uu tien hon vaiTroNhan). */
    @Column(name = "nguoi_nhan")
    private String nguoiNhan;

    /** Man hinh lien quan de bam vao mo nhanh (vd: bao-cao, yeu-cau). */
    @Column(name = "lien_ket")
    private String lienKet;

    /** Khoa chong trung lap cho thong bao tu dong (moi ngay 1 lan). */
    @Column(name = "khoa_trung", unique = true)
    private String khoaTrung;

    @Column(name = "ngay_tao")
    private LocalDateTime ngayTao = LocalDateTime.now();
}
