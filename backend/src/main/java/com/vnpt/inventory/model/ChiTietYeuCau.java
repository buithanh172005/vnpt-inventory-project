package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "chi_tiet_yeu_cau", indexes = @Index(name = "idx_ctyc_yc", columnList = "yeu_cau_id"))
@Getter
@Setter
@NoArgsConstructor
public class ChiTietYeuCau {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "yeu_cau_id", nullable = false)
    private Long yeuCauId;

    @Column(name = "model_id", nullable = false)
    private Long modelId;

    @Column(name = "so_luong", nullable = false)
    private Integer soLuong;

    public ChiTietYeuCau(Long yeuCauId, Long modelId, Integer soLuong) {
        this.yeuCauId = yeuCauId;
        this.modelId = modelId;
        this.soLuong = soLuong;
    }
}
