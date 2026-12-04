package com.vnpt.inventory.controller;

import com.vnpt.inventory.common.PageResult;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.*;
import com.vnpt.inventory.model.KiemKe;
import com.vnpt.inventory.model.LichSuGiaoDich;
import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.repository.LichSuGiaoDichRepository;
import com.vnpt.inventory.security.CurrentUser;
import com.vnpt.inventory.security.Roles;
import com.vnpt.inventory.service.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

/** Yeu cau cap phat, kiem ke, nhat ky, thong bao, bao cao. */
@RestController
@RequestMapping("/api")
public class NghiepVuController {

    private final YeuCauService yeuCau;
    private final KiemKeService kiemKe;
    private final ThongBaoService thongBao;
    private final BaoCaoService baoCao;
    private final CanhBaoScheduler canhBao;
    private final LichSuGiaoDichRepository history;
    private final CurrentUser currentUser;

    public NghiepVuController(YeuCauService yeuCau, KiemKeService kiemKe, ThongBaoService thongBao,
                              BaoCaoService baoCao, CanhBaoScheduler canhBao, LichSuGiaoDichRepository history,
                              CurrentUser currentUser) {
        this.yeuCau = yeuCau;
        this.kiemKe = kiemKe;
        this.thongBao = thongBao;
        this.baoCao = baoCao;
        this.canhBao = canhBao;
        this.history = history;
        this.currentUser = currentUser;
    }

    // ---------------- Yeu cau cap phat
    @GetMapping("/yeu-cau")
    public List<Map<String, Object>> dsYeuCau(@RequestParam(required = false) String trangThai) {
        return yeuCau.danhSach(currentUser.get(), trangThai);
    }

    @PostMapping("/yeu-cau")
    public Map<String, Object> taoYeuCau(@RequestBody YeuCauRequest req) {
        var y = yeuCau.tao(req, currentUser.get());
        return Map.of("message", "Đã gửi yêu cầu " + y.getMaYeuCau() + ". Trưởng kho sẽ nhận được thông báo để duyệt.",
            "id", y.getId(), "maPhieu", y.getMaYeuCau());
    }

    @PostMapping("/yeu-cau/{id}/duyet")
    @PreAuthorize(Roles.QUAN_LY)
    public Map<String, Object> duyet(@PathVariable Long id, @RequestBody(required = false) DuyetRequest req) {
        var y = yeuCau.duyet(id, req == null ? null : req.ghiChu(), currentUser.get());
        return Map.of("message", "Đã duyệt yêu cầu " + y.getMaYeuCau() + ". Thủ kho đã được thông báo xuất kho.",
            "id", y.getId());
    }

    @PostMapping("/yeu-cau/{id}/tu-choi")
    @PreAuthorize(Roles.QUAN_LY)
    public Map<String, Object> tuChoi(@PathVariable Long id, @RequestBody HuyRequest req) {
        var y = yeuCau.tuChoi(id, req.lyDo(), currentUser.get());
        return Map.of("message", "Đã từ chối yêu cầu " + y.getMaYeuCau(), "id", y.getId());
    }

    @PostMapping("/yeu-cau/{id}/huy")
    public Map<String, Object> huyYeuCau(@PathVariable Long id) {
        var y = yeuCau.huy(id, currentUser.get());
        return Map.of("message", "Đã hủy yêu cầu " + y.getMaYeuCau(), "id", y.getId());
    }

    // ---------------- Kiem ke
    @GetMapping("/kiem-ke")
    @PreAuthorize(Roles.KHO)
    public List<KiemKe> dsKiemKe() {
        return kiemKe.danhSach();
    }

    @GetMapping("/kiem-ke/{id}")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> ctKiemKe(@PathVariable Long id) {
        return kiemKe.chiTiet(id);
    }

    @PostMapping("/kiem-ke")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> taoKiemKe(@RequestBody KiemKeRequest req) {
        KiemKe k = kiemKe.tao(req.phamVi(), req.ghiChu());
        return Map.of("message", "Đã mở phiếu kiểm kê " + k.getMaPhieu() + " - sổ sách " + k.getSoLuongSoSach() + " thiết bị",
            "id", k.getId(), "maPhieu", k.getMaPhieu());
    }

    @PostMapping("/kiem-ke/{id}/quet")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> quet(@PathVariable Long id, @RequestBody QuetRequest req) {
        return kiemKe.quet(id, req.serial());
    }

    @PostMapping("/kiem-ke/{id}/hoan-thanh")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> hoanThanh(@PathVariable Long id) {
        KiemKe k = kiemKe.hoanThanh(id);
        return Map.of("message", "Đã chốt kiểm kê " + k.getMaPhieu() + ": khớp " + k.getSoLuongKhop()
            + ", thiếu " + k.getSoLuongThieu() + ", thừa " + k.getSoLuongThua(), "id", k.getId());
    }

    // ---------------- Nhat ky giao dich
    @GetMapping("/lich-su")
    public PageResult<LichSuGiaoDich> lichSu(
        @RequestParam(defaultValue = "") String q,
        @RequestParam(defaultValue = "") String loai,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size) {
        var tu = (tuNgay == null ? LocalDate.of(2000, 1, 1) : tuNgay).atStartOfDay();
        var den = (denNgay == null ? LocalDate.of(2999, 12, 31) : denNgay).atTime(LocalTime.MAX);
        var pr = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 500),
            Sort.by(Sort.Direction.DESC, "thoiGian", "id"));
        return PageResult.of(history.search(Texts.likeParam(q), loai.trim(), tu, den, pr), x -> x);
    }

    // ---------------- Thong bao
    @GetMapping("/thong-bao")
    public Map<String, Object> dsThongBao() {
        TaiKhoan u = currentUser.get();
        List<Map<String, Object>> list = thongBao.danhSach(u, 50);
        long chuaDoc = list.stream().filter(m -> !Boolean.TRUE.equals(m.get("daDoc"))).count();
        return Map.of("items", list, "chuaDoc", chuaDoc);
    }

    @PostMapping("/thong-bao/da-doc")
    public Map<String, Object> daDoc(@RequestBody DaDocRequest req) {
        TaiKhoan u = currentUser.get();
        List<Long> ids = req.ids();
        if (ids == null || ids.isEmpty()) {
            ids = thongBao.danhSach(u, 50).stream().map(m -> (Long) m.get("id")).toList();
        }
        thongBao.danhDauDaDoc(u, ids);
        return Map.of("message", "Đã đánh dấu đã đọc");
    }

    // ---------------- Bao cao
    @GetMapping("/bao-cao/tong-quan")
    public Map<String, Object> tongQuan() {
        return baoCao.tongQuan();
    }

    @GetMapping("/bao-cao/nhap-xuat-ton")
    @PreAuthorize(Roles.KHO)
    public Map<String, Object> nxt(
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate tuNgay,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate denNgay) {
        return baoCao.nhapXuatTon(tuNgay, denNgay);
    }

    @GetMapping("/bao-cao/bao-hanh")
    public Map<String, Object> baoHanh(@RequestParam(defaultValue = "30") int soNgay) {
        return baoCao.baoHanh(Math.max(1, Math.min(soNgay, 365)));
    }

    /** Chay lai quet canh bao ngay lap tuc (thay vi doi 7h sang). */
    @PostMapping("/bao-cao/quet-canh-bao")
    @PreAuthorize(Roles.QUAN_LY)
    public Map<String, Object> quetCanhBao() {
        canhBao.quet();
        return Map.of("message", "Đã quét cảnh báo. Xem kết quả ở chuông thông báo.");
    }
}
