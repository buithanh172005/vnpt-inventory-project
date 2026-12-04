package com.vnpt.inventory.controller;

import com.vnpt.inventory.dto.Requests.*;
import com.vnpt.inventory.security.Roles;
import com.vnpt.inventory.service.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Chung tu kho: phieu nhap, phieu xuat, phieu thu hoi, phieu xu ly (bao hong / bao hanh / thanh ly).
 */
@RestController
@RequestMapping("/api")
public class ChungTuController {

    private final PhieuNhapService nhap;
    private final PhieuXuatService xuat;
    private final PhieuThuHoiService thuHoi;
    private final PhieuXuLyService xuLy;

    public ChungTuController(PhieuNhapService nhap, PhieuXuatService xuat, PhieuThuHoiService thuHoi,
                             PhieuXuLyService xuLy) {
        this.nhap = nhap;
        this.xuat = xuat;
        this.thuHoi = thuHoi;
        this.xuLy = xuLy;
    }

    private static Map<String, Object> ok(String message, Object id, String maPhieu) {
        return Map.of("message", message, "id", id, "maPhieu", maPhieu);
    }

    // ---------------- Phieu nhap
    @GetMapping("/phieu-nhap")
    public List<Map<String, Object>> dsNhap() {
        return nhap.danhSach();
    }

    @GetMapping("/phieu-nhap/{id}")
    public Map<String, Object> ctNhap(@PathVariable Long id) {
        return nhap.chiTiet(id);
    }

    /** Kiem tra truoc (xem truoc file Excel) - khong luu du lieu. */
    @PostMapping("/phieu-nhap/kiem-tra")
    @PreAuthorize(Roles.KHO)
    public PhieuNhapService.KetQuaKiemTra kiemTraNhap(@RequestBody PhieuNhapRequest req) {
        return nhap.kiemTra(req);
    }

    @PostMapping("/phieu-nhap")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> taoNhap(@RequestBody PhieuNhapRequest req) {
        var p = nhap.taoPhieu(req);
        return ok("Đã lập phiếu nhập " + p.getMaPhieu() + " - nhập " + p.getSoLuong() + " thiết bị vào kho",
            p.getId(), p.getMaPhieu());
    }

    @PostMapping("/phieu-nhap/{id}/huy")
    @PreAuthorize(Roles.QUAN_LY)
    public Map<String, Object> huyNhap(@PathVariable Long id, @RequestBody HuyRequest req) {
        var p = nhap.huy(id, req.lyDo());
        return ok("Đã hủy phiếu nhập " + p.getMaPhieu(), p.getId(), p.getMaPhieu());
    }

    // ---------------- Phieu xuat
    @GetMapping("/phieu-xuat")
    public List<Map<String, Object>> dsXuat() {
        return xuat.danhSach();
    }

    @GetMapping("/phieu-xuat/{id}")
    public Map<String, Object> ctXuat(@PathVariable Long id) {
        return xuat.chiTiet(id);
    }

    @PostMapping("/phieu-xuat")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> taoXuat(@RequestBody PhieuXuatRequest req) {
        var p = xuat.taoPhieu(req);
        return ok("Đã lập phiếu xuất " + p.getMaPhieu() + " - cấp " + p.getSoLuong() + " thiết bị cho " + p.getNguoiNhan(),
            p.getId(), p.getMaPhieu());
    }

    @PostMapping("/phieu-xuat/{id}/huy")
    @PreAuthorize(Roles.QUAN_LY)
    public Map<String, Object> huyXuat(@PathVariable Long id, @RequestBody HuyRequest req) {
        var p = xuat.huy(id, req.lyDo());
        return ok("Đã hủy phiếu xuất " + p.getMaPhieu() + ", thiết bị đã về kho", p.getId(), p.getMaPhieu());
    }

    // ---------------- Phieu thu hoi
    @GetMapping("/phieu-thu-hoi")
    public List<Map<String, Object>> dsThuHoi() {
        return thuHoi.danhSach();
    }

    @GetMapping("/phieu-thu-hoi/{id}")
    public Map<String, Object> ctThuHoi(@PathVariable Long id) {
        return thuHoi.chiTiet(id);
    }

    @PostMapping("/phieu-thu-hoi")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> taoThuHoi(@RequestBody PhieuThuHoiRequest req) {
        var p = thuHoi.taoPhieu(req);
        String hong = p.getSoLuongHong() != null && p.getSoLuongHong() > 0 ? " (" + p.getSoLuongHong() + " hỏng)" : "";
        return ok("Đã lập phiếu thu hồi " + p.getMaPhieu() + " - " + p.getSoLuong() + " thiết bị" + hong,
            p.getId(), p.getMaPhieu());
    }

    // ---------------- Phieu xu ly
    @GetMapping("/phieu-xu-ly")
    public List<Map<String, Object>> dsXuLy(@RequestParam(required = false) String loai) {
        return xuLy.danhSach(loai);
    }

    @GetMapping("/phieu-xu-ly/{id}")
    public Map<String, Object> ctXuLy(@PathVariable Long id) {
        return xuLy.chiTiet(id);
    }

    @PostMapping("/phieu-xu-ly")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> taoXuLy(@RequestBody PhieuXuLyRequest req) {
        var p = xuLy.taoPhieu(req);
        return ok("Đã lập phiếu " + PhieuXuLyService.TEN_LOAI.get(p.getLoai()).toLowerCase() + " " + p.getMaPhieu()
            + " - " + p.getSoLuong() + " thiết bị", p.getId(), p.getMaPhieu());
    }
}
