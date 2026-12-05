package com.vnpt.inventory.controller;

import com.vnpt.inventory.dto.Requests.CauHinhTuDongRequest;
import com.vnpt.inventory.dto.Requests.HuyRequest;
import com.vnpt.inventory.dto.Requests.QuetMaRequest;
import com.vnpt.inventory.dto.Requests.XuLyNgoaiLeRequest;
import com.vnpt.inventory.security.Roles;
import com.vnpt.inventory.service.NhanHangService;
import com.vnpt.inventory.service.TuDongHoaConfig;
import com.vnpt.inventory.service.YeuCauService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Nhan hang tu dong (lo hang tu ASN), ngoai le va cau hinh tu dong hoa - danh cho nguoi dung kho. */
@RestController
@RequestMapping("/api")
public class NhanHangController {

    private final NhanHangService nhanHang;
    private final TuDongHoaConfig config;
    private final YeuCauService yeuCau;
    private final String apiKey;

    public NhanHangController(NhanHangService nhanHang, TuDongHoaConfig config, YeuCauService yeuCau,
                              @Value("${app.integration.api-key:vnpt-factory-demo-2026}") String apiKey) {
        this.nhanHang = nhanHang;
        this.config = config;
        this.yeuCau = yeuCau;
        this.apiKey = apiKey;
    }

    @GetMapping("/lo-hang")
    @PreAuthorize(Roles.KHO)
    public List<Map<String, Object>> danhSach() {
        return nhanHang.danhSach();
    }

    @GetMapping("/lo-hang/{id}")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> chiTiet(@PathVariable Long id) {
        return nhanHang.chiTiet(id);
    }

    @PostMapping("/lo-hang/quet")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> quet(@RequestBody QuetMaRequest req) {
        return nhanHang.quet(req.ma(), "QUET_TAY");
    }

    @PostMapping("/lo-hang/{id}/chot")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> chot(@PathVariable Long id) {
        return nhanHang.chot(id);
    }

    @PostMapping("/lo-hang/{id}/huy")
    @PreAuthorize(Roles.QUAN_LY)
    public Map<String, Object> huy(@PathVariable Long id, @RequestBody(required = false) HuyRequest req) {
        return nhanHang.huy(id, req == null ? null : req.lyDo());
    }

    @GetMapping("/ngoai-le")
    @PreAuthorize(Roles.KHO)
    public List<Map<String, Object>> ngoaiLe(@RequestParam(required = false) String trangThai) {
        return nhanHang.danhSachNgoaiLe(trangThai);
    }

    @PostMapping("/ngoai-le/{id}/xu-ly")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> xuLy(@PathVariable Long id, @RequestBody XuLyNgoaiLeRequest req) {
        return nhanHang.xuLy(id, req.huong(), req.modelId(), req.ghiChu());
    }

    @GetMapping("/cau-hinh/tu-dong")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> cauHinh() {
        Map<String, Object> m = new LinkedHashMap<>(config.toMap());
        m.put("coApiKey", apiKey != null && !apiKey.isBlank());
        m.put("apiKeyMacDinh", "vnpt-factory-demo-2026".equals(apiKey));
        return m;
    }

    @PutMapping("/cau-hinh/tu-dong")
    @PreAuthorize(Roles.QUAN_LY)
    public Map<String, Object> luuCauHinh(@RequestBody CauHinhTuDongRequest req) {
        if (req.nhapTuDong() != null) {
            config.set(TuDongHoaConfig.NHAP_TU_DONG, String.valueOf(req.nhapTuDong()));
        }
        if (req.tuDongDuyet() != null) {
            config.set(TuDongHoaConfig.TU_DONG_DUYET, String.valueOf(req.tuDongDuyet()));
        }
        if (req.dinhMucTuDuyet() != null) {
            config.set(TuDongHoaConfig.DINH_MUC, String.valueOf(Math.max(1, Math.min(500, req.dinhMucTuDuyet()))));
        }
        Map<String, Object> m = new LinkedHashMap<>(config.toMap());
        m.put("message", "Đã lưu cấu hình tự động hóa");
        return m;
    }

    @GetMapping("/yeu-cau/{id}/goi-y-xuat")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> goiYXuat(@PathVariable Long id) {
        return yeuCau.goiYXuat(id);
    }
}
