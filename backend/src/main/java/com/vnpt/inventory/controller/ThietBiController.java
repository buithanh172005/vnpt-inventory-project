package com.vnpt.inventory.controller;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.PageResult;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.CapNhatThietBiRequest;
import com.vnpt.inventory.dto.Requests.ChuyenViTriRequest;
import com.vnpt.inventory.dto.Requests.TraCuuNhieuRequest;
import com.vnpt.inventory.model.LichSuGiaoDich;
import com.vnpt.inventory.model.ThietBi;
import com.vnpt.inventory.model.TrangThai;
import com.vnpt.inventory.repository.LichSuGiaoDichRepository;
import com.vnpt.inventory.repository.ModelThietBiRepository;
import com.vnpt.inventory.repository.ThietBiRepository;
import com.vnpt.inventory.security.Roles;
import com.vnpt.inventory.service.DanhMucLookup;
import com.vnpt.inventory.service.KhoService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/thiet-bi")
public class ThietBiController {

    private static final Set<String> SORTABLE = Set.of("ngayTao", "maThietBi", "serialNumber", "tenThietBi",
        "loaiThietBi", "trangThai", "viTriKho", "hanBaoHanh", "ngayNhap", "giaNhap");

    private final ThietBiRepository repo;
    private final LichSuGiaoDichRepository history;
    private final ModelThietBiRepository models;
    private final DanhMucLookup lookup;
    private final KhoService kho;

    public ThietBiController(ThietBiRepository repo, LichSuGiaoDichRepository history, ModelThietBiRepository models,
                             DanhMucLookup lookup, KhoService kho) {
        this.repo = repo;
        this.history = history;
        this.models = models;
        this.lookup = lookup;
        this.kho = kho;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public PageResult<Map<String, Object>> search(
        @RequestParam(defaultValue = "") String q,
        @RequestParam(defaultValue = "") String trangThai,
        @RequestParam(defaultValue = "") String loai,
        @RequestParam(required = false) Long modelId,
        @RequestParam(defaultValue = "") String viTri,
        @RequestParam(required = false) Integer baoHanhTrongNgay,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(defaultValue = "ngayTao") String sort,
        @RequestParam(defaultValue = "desc") String dir) {
        String sortField = SORTABLE.contains(sort) ? sort : "ngayTao";
        Sort s = Sort.by("asc".equalsIgnoreCase(dir) ? Sort.Direction.ASC : Sort.Direction.DESC, sortField)
            .and(Sort.by(Sort.Direction.DESC, "id"));
        PageRequest pr = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 500), s);
        boolean bh = baoHanhTrongNgay != null;
        LocalDate hanDen = bh ? LocalDate.now().plusDays(baoHanhTrongNgay) : LocalDate.of(2999, 12, 31);
        DanhMucLookup.Refs refs = lookup.load();
        List<String> tk = Texts.likeTokens(q);
        return PageResult.of(repo.search(tk.get(0), tk.get(1), tk.get(2), tk.get(3), trangThai.trim(), loai.trim(),
                modelId == null ? -1L : modelId, viTri.trim(), bh, hanDen, pr),
            t -> lookup.thietBi(t, refs));
    }

    @GetMapping("/tuy-chon")
    public Map<String, Object> options() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("loai", repo.distinctLoai());
        m.put("viTri", repo.distinctViTri());
        List<Map<String, String>> tt = new ArrayList<>();
        TrangThai.THIET_BI.forEach(s -> tt.add(Map.of("value", s, "label", TrangThai.ten(s))));
        m.put("trangThai", tt);
        return m;
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public Map<String, Object> detail(@PathVariable Long id) {
        ThietBi t = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy thiết bị"));
        Map<String, Object> m = lookup.thietBi(t, lookup.load());
        m.put("lichSu", history.findByThietBiIdOrderByThoiGianDescIdDesc(id));
        return m;
    }

    /** Tra cuu nhanh theo Serial (dung cho quet ma QR / ma vach). */
    @GetMapping("/tra-cuu")
    @Transactional(readOnly = true)
    public Map<String, Object> lookupSerial(@RequestParam String serial) {
        String s = Texts.serial(serial);
        ThietBi t = repo.findFirstBySerialNumberIgnoreCase(s == null ? "" : s)
            .orElseThrow(() -> ApiException.notFound("Không tìm thấy thiết bị có Serial " + s));
        Map<String, Object> m = lookup.thietBi(t, lookup.load());
        m.put("lichSu", history.findByThietBiIdOrderByThoiGianDescIdDesc(t.getId()));
        return m;
    }

    @PostMapping("/tra-cuu-nhieu")
    @Transactional(readOnly = true)
    public Map<String, Object> lookupMany(@RequestBody TraCuuNhieuRequest req) {
        List<String> serials = req.serials() == null ? List.of()
            : req.serials().stream().map(Texts::serial).filter(x -> !Texts.blank(x)).distinct().limit(3000).toList();
        Map<String, ThietBi> found = new HashMap<>();
        for (int i = 0; i < serials.size(); i += 500) {
            repo.findBySerialUpperIn(serials.subList(i, Math.min(serials.size(), i + 500)))
                .forEach(t -> found.put(Texts.serial(t.getSerialNumber()), t));
        }
        DanhMucLookup.Refs refs = lookup.load();
        List<Map<String, Object>> ok = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        for (String s : serials) {
            ThietBi t = found.get(s);
            if (t == null) {
                missing.add(s);
            } else {
                ok.add(lookup.thietBi(t, refs));
            }
        }
        return Map.of("timThay", ok, "khongTimThay", missing);
    }

    @PutMapping("/{id}")
    @PreAuthorize(Roles.KHO)
    @Transactional
    public Map<String, Object> update(@PathVariable Long id, @RequestBody CapNhatThietBiRequest b) {
        ThietBi t = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy thiết bị"));
        if (TrangThai.DA_THANH_LY.equals(t.getTrangThai())) {
            throw ApiException.conflict("Thiết bị đã thanh lý, không thể chỉnh sửa");
        }
        List<String> thayDoi = new ArrayList<>();
        DateTimeFormatter f = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        if (b.tenThietBi() != null && !b.tenThietBi().isBlank() && !b.tenThietBi().trim().equals(t.getTenThietBi())) {
            thayDoi.add("Tên: " + t.getTenThietBi() + " → " + b.tenThietBi().trim());
            t.setTenThietBi(b.tenThietBi().trim());
        }
        String viTri = Texts.clean(b.viTriKho());
        if (!Objects.equals(viTri, t.getViTriKho())) {
            thayDoi.add("Vị trí: " + Texts.orEmpty(t.getViTriKho()) + " → " + Texts.orEmpty(viTri));
            t.setViTriKho(viTri);
        }
        if (!Objects.equals(b.hanBaoHanh(), t.getHanBaoHanh())) {
            thayDoi.add("Hạn BH: " + (t.getHanBaoHanh() == null ? "" : t.getHanBaoHanh().format(f)) + " → "
                + (b.hanBaoHanh() == null ? "" : b.hanBaoHanh().format(f)));
            t.setHanBaoHanh(b.hanBaoHanh());
        }
        if (b.giaNhap() != null && (t.getGiaNhap() == null || b.giaNhap().compareTo(t.getGiaNhap()) != 0)) {
            if (b.giaNhap().signum() < 0) {
                throw ApiException.badRequest("Giá nhập không được âm");
            }
            thayDoi.add("Giá nhập: " + (t.getGiaNhap() == null ? "" : t.getGiaNhap().toPlainString()) + " → " + b.giaNhap().toPlainString());
            t.setGiaNhap(b.giaNhap());
        }
        if (b.modelId() != null && !b.modelId().equals(t.getModelId())) {
            var m = models.findById(b.modelId()).orElseThrow(() -> ApiException.badRequest("Model không tồn tại"));
            thayDoi.add("Model → " + m.getTenModel());
            t.setModelId(m.getId());
            t.setLoaiThietBi(m.getLoaiThietBi());
        }
        String ghiChu = Texts.clean(b.ghiChu());
        if (!Objects.equals(ghiChu, t.getGhiChu())) {
            thayDoi.add("Ghi chú");
            t.setGhiChu(ghiChu);
        }
        if (!thayDoi.isEmpty()) {
            repo.save(t);
            kho.ghiNhatKy(t, TrangThai.GD_CAP_NHAT, t.getTrangThai(), t.getTrangThai(), null,
                "Cập nhật thông tin: " + String.join("; ", thayDoi), kho.nguoiThucHien(), java.time.LocalDateTime.now());
        }
        return lookup.thietBi(t, lookup.load());
    }

    /** Dieu chuyen vi tri (sap xep lai ke) hang loat - co ghi nhat ky. */
    @PutMapping("/chuyen-vi-tri")
    @PreAuthorize(Roles.KHO)
    @Transactional
    public Map<String, Object> move(@RequestBody ChuyenViTriRequest b) {
        String viTri = Texts.clean(b.viTriKho());
        if (viTri == null) {
            throw ApiException.badRequest("Vui lòng nhập vị trí mới");
        }
        if (b.thietBiIds() == null || b.thietBiIds().isEmpty()) {
            throw ApiException.badRequest("Chưa chọn thiết bị");
        }
        List<ThietBi> list = repo.findAllByIdForUpdate(b.thietBiIds());
        int n = 0;
        String nguoi = kho.nguoiThucHien();
        for (ThietBi t : list) {
            if (!TrangThai.TRONG_KHO.equals(t.getTrangThai()) && !TrangThai.HONG.equals(t.getTrangThai())) {
                continue;
            }
            if (viTri.equals(t.getViTriKho())) {
                continue;
            }
            String cu = t.getViTriKho();
            t.setViTriKho(viTri);
            repo.save(t);
            kho.ghiNhatKy(t, TrangThai.GD_CAP_NHAT, t.getTrangThai(), t.getTrangThai(), null,
                "Điều chuyển vị trí: " + Texts.orEmpty(cu) + " → " + viTri
                    + (Texts.blank(b.ghiChu()) ? "" : " | " + b.ghiChu().trim()), nguoi, java.time.LocalDateTime.now());
            n++;
        }
        return Map.of("soLuong", n, "message", "Đã chuyển " + n + " thiết bị sang " + viTri);
    }

    /** Giu lai de tuong thich phien ban cu. */
    @GetMapping("/{id}/lich-su")
    public List<LichSuGiaoDich> history(@PathVariable Long id) {
        return history.findByThietBiIdOrderByThoiGianDescIdDesc(id);
    }
}
