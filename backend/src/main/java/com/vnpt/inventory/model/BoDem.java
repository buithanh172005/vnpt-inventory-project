package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Bo dem sinh ma chung tu tu dong (PN-2026-0001...). Khoa: tien to + nam. */
@Entity
@Table(name = "bo_dem")
@Getter
@Setter
@NoArgsConstructor
public class BoDem {

    @Id
    @Column(name = "khoa", length = 60)
    private String khoa;

    @Column(name = "gia_tri", nullable = false)
    private Long giaTri;

    public BoDem(String khoa, Long giaTri) {
        this.khoa = khoa;
        this.giaTri = giaTri;
    }
}
