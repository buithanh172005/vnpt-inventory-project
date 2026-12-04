package com.vnpt.inventory.service;

import com.vnpt.inventory.model.BoDem;
import com.vnpt.inventory.repository.BoDemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.Locale;
import java.util.function.Predicate;

/**
 * Sinh ma chung tu va ma thiet bi tu dong, khong trung lap ke ca khi nhieu nguoi thao tac cung luc
 * (khoa dong bo dem trong CSDL).
 *
 *  Chung tu: PN-2026-0001 (nhap), PX- (xuat), TH- (thu hoi), YC- (yeu cau), KK- (kiem ke),
 *            BHG- (bao hong), GBH- (gui bao hanh), NBH- (nhan bao hanh), TL- (thanh ly)
 *  Thiet bi: ONT-000125, SW-000012 ... theo loai thiet bi
 */
@Service
public class MaSoService {

    private final BoDemRepository counters;

    public MaSoService(BoDemRepository counters) {
        this.counters = counters;
    }

    @Transactional
    public String chungTu(String prefix, LocalDate ngay, Predicate<String> daTonTai) {
        int nam = (ngay == null ? LocalDate.now() : ngay).getYear();
        String khoa = prefix + "-" + nam;
        String ma;
        do {
            long so = tang(khoa);
            ma = String.format("%s-%d-%04d", prefix, nam, so);
        } while (daTonTai.test(ma));
        return ma;
    }

    @Transactional
    public String thietBi(String loaiThietBi, Predicate<String> daTonTai) {
        String prefix = tienToLoai(loaiThietBi);
        String ma;
        do {
            long so = tang("TB-" + prefix);
            ma = String.format("%s-%06d", prefix, so);
        } while (daTonTai.test(ma));
        return ma;
    }

    private long tang(String khoa) {
        BoDem dem = counters.findForUpdate(khoa).orElseGet(() -> counters.saveAndFlush(new BoDem(khoa, 0L)));
        dem.setGiaTri(dem.getGiaTri() + 1);
        counters.save(dem);
        return dem.getGiaTri();
    }

    /** Tien to ma thiet bi theo loai: ONT, SW, RT, OLT, AP, STB, SFP, UPS ... */
    public static String tienToLoai(String loai) {
        if (loai == null || loai.isBlank()) {
            return "TB";
        }
        String s = boDau(loai).toUpperCase(Locale.ROOT);
        if (s.contains("ONT") || s.contains("MODEM") || s.contains("GPON")) return "ONT";
        if (s.contains("OLT")) return "OLT";
        if (s.contains("SWITCH")) return "SW";
        if (s.contains("ROUTER")) return "RT";
        if (s.contains("MESH") || s.contains("WIFI") || s.contains("ACCESS POINT")) return "AP";
        if (s.contains("STB") || s.contains("SMARTBOX") || s.contains("TRUYEN HINH") || s.contains("SET-TOP")) return "STB";
        if (s.contains("SFP") || s.contains("MODULE")) return "SFP";
        if (s.contains("UPS") || s.contains("NGUON")) return "UPS";
        if (s.contains("CAMERA")) return "CAM";
        String letters = s.replaceAll("[^A-Z]", "");
        return letters.isEmpty() ? "TB" : letters.substring(0, Math.min(3, letters.length()));
    }

    static String boDau(String s) {
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.replace('đ', 'd').replace('Đ', 'D');
    }
}
