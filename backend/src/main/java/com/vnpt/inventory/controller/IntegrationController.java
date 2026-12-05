package com.vnpt.inventory.controller;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.dto.Requests.AsnRequest;
import com.vnpt.inventory.dto.Requests.DonLapDatRequest;
import com.vnpt.inventory.dto.Requests.QuetMaRequest;
import com.vnpt.inventory.model.ModelThietBi;
import com.vnpt.inventory.model.TrangThai;
import com.vnpt.inventory.repository.ModelThietBiRepository;
import com.vnpt.inventory.repository.ThietBiRepository;
import com.vnpt.inventory.service.NhanHangService;
import com.vnpt.inventory.service.YeuCauService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/**
 * API cho he thong ben ngoai (khong dung tai khoan nguoi dung, xac thuc bang header X-API-Key):
 *  - Nha may / nha cung cap: gui thong bao giao hang (ASN), cong kho quet thung tu dong.
 *  - He thong quan ly lap dat: gui don lap dat -> kho tu tao & tu duyet yeu cau cap phat.
 */
@RestController
@RequestMapping("/api/integration")
public class IntegrationController {

    private final String apiKey;
    private final NhanHangService nhanHang;
    private final YeuCauService yeuCau;
    private final ModelThietBiRepository models;
    private final ThietBiRepository devices;

    public IntegrationController(@Value("${app.integration.api-key:vnpt-factory-demo-2026}") String apiKey,
                                 NhanHangService nhanHang, YeuCauService yeuCau, ModelThietBiRepository models,
                                 ThietBiRepository devices) {
        this.apiKey = apiKey;
        this.nhanHang = nhanHang;
        this.yeuCau = yeuCau;
        this.models = models;
        this.devices = devices;
    }

    private void check(String key) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "API tích hợp chưa được cấu hình (INTEGRATION_API_KEY)");
        }
        if (key == null || !MessageDigest.isEqual(key.getBytes(StandardCharsets.UTF_8), apiKey.getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sai hoặc thiếu X-API-Key");
        }
    }

    @GetMapping("/ping")
    public Map<String, Object> ping(@RequestHeader(value = "X-API-Key", required = false) String key) {
        check(key);
        return Map.of("ok", true, "heThong", "VNPT Inventory");
    }

    /** Danh muc model ma kho dang quan ly (nha may dung de dong goi dung ma). */
    @GetMapping("/models")
    public List<Map<String, Object>> models(@RequestHeader(value = "X-API-Key", required = false) String key) {
        check(key);
        Map<Long, Long> ton = new HashMap<>();
        devices.countByModelWithTrangThai(TrangThai.TRONG_KHO).forEach(r -> ton.put((Long) r[0], ((Number) r[1]).longValue()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (ModelThietBi m : models.findAll()) {
            if (Boolean.FALSE.equals(m.getKichHoat())) {
                continue;
            }
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("maModel", m.getMaModel());
            r.put("tenModel", m.getTenModel());
            r.put("loaiThietBi", m.getLoaiThietBi());
            r.put("hangSanXuat", m.getHangSanXuat());
            r.put("donGia", m.getDonGia());
            r.put("tonKho", ton.getOrDefault(m.getId(), 0L));
            r.put("tonToiThieu", m.getTonToiThieu());
            out.add(r);
        }
        out.sort(Comparator.comparing(r -> String.valueOf(r.get("maModel"))));
        return out;
    }

    /** De xuat dat hang: model duoi ton toi thieu (nha may / phong mua hang dung de len ke hoach san xuat). */
    @GetMapping("/de-xuat-dat-hang")
    public List<Map<String, Object>> deXuat(@RequestHeader(value = "X-API-Key", required = false) String key) {
        check(key);
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> r : models(key)) {
            long ton = (Long) r.get("tonKho");
            Integer min = (Integer) r.get("tonToiThieu");
            if (min != null && min > 0 && ton < min) {
                Map<String, Object> x = new LinkedHashMap<>(r);
                x.put("soLuongDeXuat", Math.max(min * 2L - ton, 10));
                out.add(x);
            }
        }
        return out;
    }

    @PostMapping("/asn")
    public Map<String, Object> asn(@RequestHeader(value = "X-API-Key", required = false) String key,
                                   @RequestBody AsnRequest req) {
        check(key);
        return nhanHang.nhanAsn(req);
    }

    /** Cong kho / bang tai co dau doc tu dong quet tem thung. */
    @PostMapping("/gate-scan")
    public Map<String, Object> gateScan(@RequestHeader(value = "X-API-Key", required = false) String key,
                                        @RequestBody QuetMaRequest req) {
        check(key);
        return nhanHang.quet(req.ma(), "CONG_TU_DONG");
    }

    @GetMapping("/lo-hang/{maLo}")
    public Map<String, Object> loHang(@RequestHeader(value = "X-API-Key", required = false) String key,
                                      @PathVariable String maLo) {
        check(key);
        return nhanHang.chiTietTheoMa(maLo);
    }

    @PostMapping("/don-lap-dat")
    public Map<String, Object> donLapDat(@RequestHeader(value = "X-API-Key", required = false) String key,
                                         @RequestBody DonLapDatRequest req) {
        check(key);
        return yeuCau.tuDonLapDat(req);
    }

    @GetMapping("/don-lap-dat/{maDon}")
    public Map<String, Object> trangThaiDon(@RequestHeader(value = "X-API-Key", required = false) String key,
                                            @PathVariable String maDon) {
        check(key);
        return yeuCau.trangThaiDon(maDon);
    }
}
