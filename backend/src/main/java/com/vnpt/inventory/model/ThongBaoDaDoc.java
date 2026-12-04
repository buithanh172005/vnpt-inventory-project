package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "thong_bao_da_doc",
    uniqueConstraints = @UniqueConstraint(name = "uk_tbdd", columnNames = {"thong_bao_id", "ten_dang_nhap"}))
@Getter
@Setter
@NoArgsConstructor
public class ThongBaoDaDoc {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "thong_bao_id", nullable = false)
    private Long thongBaoId;

    @Column(name = "ten_dang_nhap", nullable = false)
    private String tenDangNhap;

    @Column(name = "thoi_gian")
    private LocalDateTime thoiGian = LocalDateTime.now();

    public ThongBaoDaDoc(Long thongBaoId, String tenDangNhap) {
        this.thongBaoId = thongBaoId;
        this.tenDangNhap = tenDangNhap;
    }
}
