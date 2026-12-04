package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.ErrorItem;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.DongNhap;
import com.vnpt.inventory.dto.Requests.PhieuNhapRequest;
import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Nhap kho: lap phieu tu form hoac tu file Excel cua nha cung cap.
 * Kiem tra TOAN BO cac dong va tra ve moi loi mot lan (khong dung o loi dau tien).
 */
@Service
public class PhieuNhapService {

    public static final int MAX_DONG = 3000;

    private final PhieuNhapRepository receipts;
    private final ChiTietPhieuNhapRepository details;
    private final ThietBiRepository devices;
    private final ModelThietBiRepository models;
    private final NhaCungCapRepository suppliers;
    private final LichSuGiaoDichRepository history;
    private final MaSoService maSo;
    private final KhoService kho;
    private final ThongBaoService thongBao;
    private final DanhMucLookup lookup;

    public PhieuNhapService(PhieuNhapRepository receipts, ChiTietPhieuNhapRepository details, ThietBiRepository devices,
                            ModelThietBiRepository models, NhaCungCapRepository suppliers,
                            LichSuGiaoDichRepository history, MaSoService maSo, KhoService kho,
                            ThongBaoService thongBao, DanhMucLookup lookup) {
        this.receipts = receipts;
        this.details = details;
        this.devices = devices;
        this.models = models;
        this.suppliers = suppliers;
        this.history = history;
        this.maSo = maSo;
        this.kho = kho;
        this.thongBao = thongBao;
        this.lookup = lookup;
    }

    /** Ket qua kiem tra truoc khi luu (dung cho man hinh xem truoc file Excel). */
    public record KetQuaKiemTra(boolean hopLe, int soDong, BigDecimal tongGiaTri, List<ErrorItem> errors) {
    }

    private record DongHopLe(DongNhap dong, String serial, ModelThietBi model, String ten, String loai,
                             BigDecimal gia, LocalDate hanBaoHanh) {
    }

    @Transactional(readOnly = true)
    public KetQuaKiemTra kiemTra(PhieuNhapRequest req) {
        List<ErrorItem> errors = new ArrayList<>();
        List<DongHopLe> rows = validate(req, errors);
        BigDecimal tong = rows.stream().map(r -> r.gia() == null ? BigDecimal.ZERO : r.gia())
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        int soDong = req.thietBi() == null ? 0 : req.thietBi().size();
        return new KetQuaKiemTra(errors.isEmpty(), soDong, tong, errors);
    }

    private List<DongHopLe> validate(PhieuNhapRequest req, List<ErrorItem> errors) {
        if (req.ngayNhap() == null) {
            errors.add(ErrorItem.of("Vui lòng chọn ngày nhập"));
        } else if (req.ngayNhap().isAfter(LocalDate.now())) {
            errors.add(ErrorItem.of("Ngày nhập không được sau ngày hôm nay"));
        }
        if (req.nhaCungCapId() == null) {
            errors.add(ErrorItem.of("Vui lòng chọn nhà cung cấp"));
        } else if (!suppliers.existsById(req.nhaCungCapId())) {
            errors.add(ErrorItem.of("Nhà cung cấp không tồn tại"));
        }
        List<DongNhap> input = req.thietBi() == null ? List.of() : req.thietBi();
        if (input.isEmpty()) {
            errors.add(ErrorItem.of("Phiếu nhập phải có ít nhất một thiết bị"));
            return List.of();
        }
        if (input.size() > MAX_DONG) {
            errors.add(ErrorItem.of("Mỗi phiếu nhập tối đa " + MAX_DONG + " thiết bị. Vui lòng tách thành nhiều phiếu."));
            return List.of();
        }

        Map<Long, ModelThietBi> modelMap = new HashMap<>();
        models.findAll().forEach(m -> modelMap.put(m.getId(), m));

        // Serial trung voi CSDL: truy van 1 lan cho ca file
        Set<String> serialsInput = new HashSet<>();
        for (DongNhap d : input) {
            String s = d == null ? null : Texts.serial(d.serialNumber());
            if (!Texts.blank(s)) {
                serialsInput.add(s);
            }
        }
        Set<String> serialsDb = new HashSet<>();
        if (!serialsInput.isEmpty()) {
            List<String> all = new ArrayList<>(serialsInput);
            for (int i = 0; i < all.size(); i += 500) {
                devices.findBySerialUpperIn(all.subList(i, Math.min(all.size(), i + 500)))
                    .forEach(t -> serialsDb.add(Texts.serial(t.getSerialNumber())));
            }
        }

        Map<String, Integer> seen = new HashMap<>();
        List<DongHopLe> ok = new ArrayList<>();
        LocalDate ngayNhap = req.ngayNhap() == null ? LocalDate.now() : req.ngayNhap();
        for (int i = 0; i < input.size(); i++) {
            int dong = i + 1;
            DongNhap d = input.get(i);
            if (d == null) {
                errors.add(ErrorItem.row(dong, null, "Dòng trống"));
                continue;
            }
            int before = errors.size();
            String serial = Texts.serial(d.serialNumber());
            if (Texts.blank(serial)) {
                errors.add(ErrorItem.row(dong, "serialNumber", "Thiếu Serial Number"));
            } else if (serial.length() > 64) {
                errors.add(ErrorItem.row(dong, "serialNumber", "Serial quá dài (tối đa 64 ký tự)"));
            } else if (seen.containsKey(serial)) {
                errors.add(ErrorItem.row(dong, "serialNumber",
                    "Serial " + serial + " bị trùng với dòng " + seen.get(serial) + " trong cùng phiếu"));
            } else if (serialsDb.contains(serial)) {
                errors.add(ErrorItem.row(dong, "serialNumber", "Serial " + serial + " đã tồn tại trong hệ thống"));
            }
            if (!Texts.blank(serial)) {
                seen.putIfAbsent(serial, dong);
            }

            ModelThietBi model = null;
            if (d.modelId() != null) {
                model = modelMap.get(d.modelId());
                if (model == null) {
                    errors.add(ErrorItem.row(dong, "modelId", "Model thiết bị không tồn tại"));
                } else if (Boolean.FALSE.equals(model.getKichHoat())) {
                    errors.add(ErrorItem.row(dong, "modelId", "Model " + model.getMaModel() + " đã ngừng sử dụng"));
                }
            }
            String ten = model != null ? model.getTenModel() : Texts.clean(d.tenThietBi());
            String loai = model != null ? model.getLoaiThietBi() : Texts.clean(d.loaiThietBi());
            if (model == null && d.modelId() == null) {
                if (ten == null) {
                    errors.add(ErrorItem.row(dong, "tenThietBi", "Chọn model hoặc nhập tên thiết bị"));
                }
                if (loai == null) {
                    errors.add(ErrorItem.row(dong, "loaiThietBi", "Chọn model hoặc nhập loại thiết bị"));
                }
            }
            BigDecimal gia = d.giaNhap() != null ? d.giaNhap() : (model != null ? model.getDonGia() : null);
            if (gia != null && gia.signum() < 0) {
                errors.add(ErrorItem.row(dong, "giaNhap", "Đơn giá không được âm"));
            }
            LocalDate han = d.hanBaoHanh();
            if (han == null && model != null && model.getSoThangBaoHanh() != null && model.getSoThangBaoHanh() > 0) {
                han = ngayNhap.plusMonths(model.getSoThangBaoHanh());
            }
            if (han != null && han.isBefore(ngayNhap)) {
                errors.add(ErrorItem.row(dong, "hanBaoHanh", "Hạn bảo hành trước ngày nhập"));
            }
            if (errors.size() == before) {
                ok.add(new DongHopLe(d, serial, model, ten, loai, gia, han));
            }
        }
        return ok;
    }

    @Transactional
    public PhieuNhap taoPhieu(PhieuNhapRequest req) {
        List<ErrorItem> errors = new ArrayList<>();
        List<DongHopLe> rows = validate(req, errors);
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                "Phiếu nhập có " + errors.size() + " lỗi, chưa được lưu. Vui lòng sửa và thử lại.", errors);
        }
        String viTriMacDinh = Texts.clean(req.viTriKhoMacDinh());

        PhieuNhap p = new PhieuNhap();
        p.setMaPhieu(maSo.chungTu("PN", req.ngayNhap(), receipts::existsByMaPhieu));
        p.setNgayNhap(req.ngayNhap());
        p.setNhaCungCapId(req.nhaCungCapId());
        p.setSoChungTu(Texts.clean(req.soChungTu()));
        p.setNguoiGiao(Texts.clean(req.nguoiGiao()));
        p.setGhiChu(Texts.clean(req.ghiChu()));
        p.setNguoiTao(kho.nguoiThucHien());
        p.setTrangThai(TrangThai.PHIEU_HOAN_THANH);
        p.setNgayTao(LocalDateTime.now());
        p.setSoLuong(rows.size());
        p.setTongGiaTri(rows.stream().map(r -> r.gia() == null ? BigDecimal.ZERO : r.gia())
            .reduce(BigDecimal.ZERO, BigDecimal::add));
        PhieuNhap saved = receipts.save(p);

        String nguoi = kho.nguoiThucHien();
        LocalDateTime now = LocalDateTime.now();
        for (DongHopLe r : rows) {
            ThietBi t = new ThietBi();
            t.setSerialNumber(r.serial());
            t.setMaThietBi(maSo.thietBi(r.loai(), devices::existsByMaThietBi));
            t.setTenThietBi(r.ten());
            t.setLoaiThietBi(r.loai());
            t.setModelId(r.model() == null ? null : r.model().getId());
            t.setTrangThai(TrangThai.TRONG_KHO);
            String viTri = Texts.clean(r.dong().viTriKho());
            t.setViTriKho(viTri != null ? viTri : viTriMacDinh);
            t.setHanBaoHanh(r.hanBaoHanh());
            t.setGiaNhap(r.gia());
            t.setNhaCungCapId(saved.getNhaCungCapId());
            t.setNgayNhap(saved.getNgayNhap());
            t.setGhiChu(Texts.clean(r.dong().ghiChu()));
            t.setNgayTao(now);
            ThietBi tb = devices.save(t);
            details.save(new ChiTietPhieuNhap(saved.getId(), tb.getId(), tb.getSerialNumber()));
            kho.ghiNhatKy(tb, TrangThai.GD_NHAP, null, TrangThai.TRONG_KHO, saved.getMaPhieu(),
                "Nhập kho theo phiếu " + saved.getMaPhieu(), nguoi, now);
        }
        thongBao.guiVaiTro("CHUNG_TU", ThongBaoService.INFO,
            "Phiếu nhập " + saved.getMaPhieu() + " đã hoàn thành",
            "Nhập " + rows.size() + " thiết bị vào kho bởi " + nguoi + ".", "phieu-nhap",
            TaiKhoan.MANAGER, TaiKhoan.ADMIN);
        return saved;
    }

    /**
     * Huy phieu nhap: chi khi toan bo thiet bi cua phieu van con trong kho va chua phat sinh nghiep vu nao khac.
     * Thiet bi bi go khoi he thong (de co the nhap lai dung), nhat ky va chung tu duoc giu lai de doi chieu.
     */
    @Transactional
    public PhieuNhap huy(Long id, String lyDo) {
        if (Texts.blank(lyDo)) {
            throw ApiException.badRequest("Vui lòng nhập lý do hủy phiếu");
        }
        PhieuNhap p = receipts.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu nhập"));
        if (TrangThai.PHIEU_DA_HUY.equals(p.getTrangThai())) {
            throw ApiException.conflict("Phiếu " + p.getMaPhieu() + " đã bị hủy trước đó");
        }
        List<ChiTietPhieuNhap> ct = details.findByPhieuNhapId(id);
        List<Long> ids = ct.stream().map(ChiTietPhieuNhap::getThietBiId).filter(Objects::nonNull).toList();
        List<ThietBi> list = ids.isEmpty() ? List.of() : devices.findAllByIdForUpdate(ids);
        List<ErrorItem> errors = new ArrayList<>();
        for (ThietBi t : list) {
            if (!TrangThai.TRONG_KHO.equals(t.getTrangThai())) {
                errors.add(ErrorItem.of("Serial " + t.getSerialNumber() + " đang ở trạng thái \""
                    + TrangThai.ten(t.getTrangThai()) + "\""));
            } else if (history.countByThietBiIdAndLoaiGiaoDichNotIn(t.getId(),
                List.of(TrangThai.GD_NHAP, TrangThai.GD_CAP_NHAT)) > 0) {
                errors.add(ErrorItem.of("Serial " + t.getSerialNumber() + " đã phát sinh nghiệp vụ sau khi nhập"));
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT,
                "Không thể hủy phiếu vì có " + errors.size() + " thiết bị đã phát sinh nghiệp vụ", errors);
        }
        String nguoi = kho.nguoiThucHien();
        LocalDateTime now = LocalDateTime.now();
        for (ThietBi t : list) {
            kho.ghiNhatKy(t, TrangThai.GD_HUY_PHIEU, TrangThai.TRONG_KHO, TrangThai.DA_HUY, p.getMaPhieu(),
                "Hủy phiếu nhập " + p.getMaPhieu() + ": " + lyDo.trim(), nguoi, now);
            devices.delete(t);
        }
        p.setTrangThai(TrangThai.PHIEU_DA_HUY);
        p.setLyDoHuy(lyDo.trim() + " — " + nguoi);
        return receipts.save(p);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach() {
        Map<Long, Long> counts = new HashMap<>();
        details.countGroupByPhieu().forEach(r -> counts.put((Long) r[0], (Long) r[1]));
        Map<Long, String> ncc = new HashMap<>();
        suppliers.findAll().forEach(n -> ncc.put(n.getId(), n.getTenNcc()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (PhieuNhap p : receipts.findAll(Sort.by(Sort.Direction.DESC, "ngayNhap", "id"))) {
            Map<String, Object> m = toMap(p);
            m.put("tenNhaCungCap", ncc.get(p.getNhaCungCapId()));
            if (p.getSoLuong() == null) {
                m.put("soLuong", counts.getOrDefault(p.getId(), 0L));
            }
            out.add(m);
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> chiTiet(Long id) {
        PhieuNhap p = receipts.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu nhập"));
        DanhMucLookup.Refs refs = lookup.load();
        Map<String, Object> m = toMap(p);
        NhaCungCap n = p.getNhaCungCapId() == null ? null : refs.suppliers().get(p.getNhaCungCapId());
        m.put("tenNhaCungCap", n == null ? null : n.getTenNcc());
        m.put("nhaCungCap", n);
        List<ChiTietPhieuNhap> ct = details.findByPhieuNhapId(id);
        Map<Long, ThietBi> tb = new HashMap<>();
        devices.findAllById(ct.stream().map(ChiTietPhieuNhap::getThietBiId).filter(Objects::nonNull).toList())
            .forEach(t -> tb.put(t.getId(), t));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ChiTietPhieuNhap c : ct) {
            ThietBi t = tb.get(c.getThietBiId());
            if (t != null) {
                rows.add(lookup.thietBi(t, refs));
            } else {
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("id", c.getThietBiId());
                r.put("serialNumber", c.getSerialNumber());
                r.put("tenThietBi", "(đã hủy cùng phiếu)");
                r.put("trangThai", TrangThai.DA_HUY);
                r.put("tenTrangThai", TrangThai.ten(TrangThai.DA_HUY));
                rows.add(r);
            }
        }
        m.put("soLuong", p.getSoLuong() == null ? rows.size() : p.getSoLuong());
        m.put("thietBi", rows);
        return m;
    }

    private Map<String, Object> toMap(PhieuNhap p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("maPhieu", p.getMaPhieu());
        m.put("ngayNhap", p.getNgayNhap());
        m.put("nhaCungCapId", p.getNhaCungCapId());
        m.put("soChungTu", p.getSoChungTu());
        m.put("nguoiGiao", p.getNguoiGiao());
        m.put("nguoiTao", p.getNguoiTao());
        m.put("ghiChu", p.getGhiChu());
        m.put("soLuong", p.getSoLuong());
        m.put("tongGiaTri", p.getTongGiaTri());
        m.put("trangThai", p.getTrangThai() == null ? TrangThai.PHIEU_HOAN_THANH : p.getTrangThai());
        m.put("lyDoHuy", p.getLyDoHuy());
        m.put("ngayTao", p.getNgayTao());
        return m;
    }
}
