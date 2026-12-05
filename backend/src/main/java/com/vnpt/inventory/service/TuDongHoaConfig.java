package com.vnpt.inventory.service;

import com.vnpt.inventory.model.CauHinh;
import com.vnpt.inventory.repository.CauHinhRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Cong tac tu dong hoa (luu trong bang cau_hinh, Truong kho bat / tat tren giao dien):
 *  - nhapTuDong     : quet du thung cua lo -> tu lap phieu nhap, khong can bam xac nhan.
 *  - tuDongDuyet    : don lap dat trong dinh muc va du hang -> tu duyet yeu cau cap phat.
 *  - dinhMucTuDuyet : so thiet bi toi da / don duoc tu duyet.
 */
@Service
public class TuDongHoaConfig {

    public static final String NHAP_TU_DONG = "auto.nhap_tu_dong";
    public static final String TU_DONG_DUYET = "auto.tu_dong_duyet";
    public static final String DINH_MUC = "auto.dinh_muc_tu_duyet";

    private final CauHinhRepository repo;

    public TuDongHoaConfig(CauHinhRepository repo) {
        this.repo = repo;
    }

    private String get(String key, String def) {
        return repo.findById(key).map(CauHinh::getGiaTri).orElse(def);
    }

    public boolean nhapTuDong() {
        return Boolean.parseBoolean(get(NHAP_TU_DONG, "true"));
    }

    public boolean tuDongDuyet() {
        return Boolean.parseBoolean(get(TU_DONG_DUYET, "true"));
    }

    public int dinhMucTuDuyet() {
        try {
            return Integer.parseInt(get(DINH_MUC, "10"));
        } catch (NumberFormatException e) {
            return 10;
        }
    }

    public void set(String key, String value) {
        repo.save(new CauHinh(key, value));
    }

    public Map<String, Object> toMap() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("nhapTuDong", nhapTuDong());
        m.put("tuDongDuyet", tuDongDuyet());
        m.put("dinhMucTuDuyet", dinhMucTuDuyet());
        return m;
    }
}
