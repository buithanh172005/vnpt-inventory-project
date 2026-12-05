package com.vnpt.inventory.service;

import com.vnpt.inventory.repository.ThietBiRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Xep kho tu dong (putaway): moi nhom thiet bi co khu ke rieng; chon ke con trong nhieu nhat.
 * Ke day (vuot SUC_CHUA) thi chuyen sang "Khu tam nhan hang" va canh bao.
 */
@Service
public class XepKhoService {

    public static final int SUC_CHUA = 400;
    public static final String KHU_TAM = "Khu tạm nhận hàng";

    private final ThietBiRepository devices;

    public XepKhoService(ThietBiRepository devices) {
        this.devices = devices;
    }

    public static List<String> khuCuaLoai(String loai) {
        String s = MaSoService.tienToLoai(loai);
        return switch (s) {
            case "ONT" -> List.of("Kệ A1", "Kệ A2", "Kệ A3", "Kệ A4");
            case "AP" -> List.of("Kệ B1");
            case "STB" -> List.of("Kệ B2");
            case "SW", "RT" -> List.of("Kệ C1");
            case "SFP" -> List.of("Kệ C2");
            default -> List.of("Kệ D1");
        };
    }

    /** Phien xep kho: ghi nho so luong da phan bo trong cung mot lan nhan de chia deu cac ke. */
    public class PhienXep {
        private final Map<String, Long> dangCo = new HashMap<>();

        PhienXep() {
            for (Object[] r : devices.countTrongKhoTheoViTri()) {
                if (r[0] != null) {
                    dangCo.put((String) r[0], ((Number) r[1]).longValue());
                }
            }
        }

        public String chonKe(String loaiThietBi, int soLuong) {
            String best = null;
            long min = Long.MAX_VALUE;
            for (String ke : khuCuaLoai(loaiThietBi)) {
                long c = dangCo.getOrDefault(ke, 0L);
                if (c + soLuong <= SUC_CHUA && c < min) {
                    min = c;
                    best = ke;
                }
            }
            if (best == null) {
                best = KHU_TAM;
            }
            dangCo.merge(best, (long) soLuong, Long::sum);
            return best;
        }
    }

    public PhienXep moPhien() {
        return new PhienXep();
    }
}
