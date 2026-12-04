package com.vnpt.inventory.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Cau hinh he thong dang khoa - gia tri. */
@Entity
@Table(name = "cau_hinh")
@Getter
@Setter
@NoArgsConstructor
public class CauHinh {

    @Id
    @Column(name = "khoa", length = 80)
    private String khoa;

    @Column(name = "gia_tri", length = 1000)
    private String giaTri;

    public CauHinh(String khoa, String giaTri) {
        this.khoa = khoa;
        this.giaTri = giaTri;
    }
}
