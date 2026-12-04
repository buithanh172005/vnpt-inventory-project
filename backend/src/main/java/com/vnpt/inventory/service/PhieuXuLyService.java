package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.ErrorItem;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.DongXuLy;
import com.vnpt.inventory.dto.Requests.PhieuXuLyRequest;
import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import com.vnpt.inventory.security.CurrentUser;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Xu ly thiet bi ngoai luong nhap/xuat:
 *  - BAO_HONG       : Trong kho -> Hong (phat hien hong khi kiem tra ke)
 *  - GUI_BAO_HANH   : Trong kho / Hong -> Dang bao hanh (gui hang / trung tam sua chua)
 *  - NHAN_BAO_HANH  : Dang bao hanh -> Trong kho (sua xong) hoac Hong (khong sua duoc)
 *  - THANH_LY       : Hong / Trong kho -> Da thanh ly (chi Truong kho / Quan tri)
 */
@Service
public class PhieuXuLyService {

    private static final Map<String, String> TIEN_TO = Map.of(
        PhieuXuLy.BAO_HONG, "BHG",
        PhieuXuLy.GUI_BAO_HANH, "GBH",
        PhieuXuLy.NHAN_BAO_HANH, "NBH",
        PhieuXuLy.THANH_LY, "TL");

    public static final Map<String, String> TEN_LOAI = Map.of(
        PhieuXuLy.BAO_HONG, "Báo hỏng",
        PhieuXuLy.GUI_BAO_HANH, "Gửi bảo hành / sửa chữa",
        PhieuXuLy.NHAN_BAO_HANH, "Nhận thiết bị bảo hành về",
        PhieuXuLy.THANH_LY, "Thanh lý");

    private final PhieuXuLyRepository receipts;
    private final ChiTietPhieuXuLyRepository details;
    private final ThietBiRepository devices;
    private final MaSoService maSo;
    private final KhoService kho;
    private final CurrentUser currentUser;
    private final DanhMucLookup lookup;

    public PhieuXuLyService(PhieuXuLyRepository receipts, ChiTietPhieuXuLyRepository details, ThietBiRepository devices,
                            MaSoService maSo, KhoService kho, CurrentUser currentUser, DanhMucLookup lookup) {
        this.receipts = receipts;
        this.details = details;
        this.devices = devices;
        this.maSo = maSo;
        this.kho = kho;
        this.currentUser = currentUser;
        this.lookup = lookup;
    }

    private static Set<String> trangThaiHopLe(String loai) {
        return switch (loai) {
            case PhieuXuLy.BAO_HONG -> Set.of(TrangThai.TRONG_KHO);
            case PhieuXuLy.GUI_BAO_HANH -> Set.of(TrangThai.TRONG_KHO, TrangThai.HONG);
            case PhieuXuLy.NHAN_BAO_HANH -> Set.of(TrangThai.DANG_BAO_HANH);
            case PhieuXuLy.THANH_LY -> Set.of(TrangThai.HONG, TrangThai.TRONG_KHO);
            default -> Set.of();
        };
    }

    @Transactional
    public PhieuXuLy taoPhieu(PhieuXuLyRequest req) {
        String loai = req.loai() == null ? "" : req.loai().trim().toUpperCase(Locale.ROOT);
        if (!TIEN_TO.containsKey(loai)) {
            throw ApiException.badRequest("Loại phiếu xử lý không hợp lệ");
        }
        if (PhieuXuLy.THANH_LY.equals(loai) && !currentUser.hasRole(TaiKhoan.ADMIN, TaiKhoan.MANAGER)) {
            throw ApiException.forbidden("Chỉ Trưởng kho hoặc Quản trị được lập phiếu thanh lý");
        }
        List<ErrorItem> errors = new ArrayList<>();
        if (req.ngayXuLy() == null) {
            errors.add(ErrorItem.of("Vui lòng chọn ngày xử lý"));
        } else if (req.ngayXuLy().isAfter(LocalDate.now())) {
            errors.add(ErrorItem.of("Ngày xử lý không được sau ngày hôm nay"));
        }
        if (PhieuXuLy.GUI_BAO_HANH.equals(loai) && Texts.blank(req.doiTac())) {
            errors.add(ErrorItem.of("Vui lòng nhập hãng / trung tâm bảo hành nhận thiết bị"));
        }
        if (PhieuXuLy.THANH_LY.equals(loai) && Texts.blank(req.soBienBan())) {
            errors.add(ErrorItem.of("Vui lòng nhập số biên bản / quyết định thanh lý"));
        }
        List<DongXuLy> input = req.thietBi() == null ? List.of() : req.thietBi();
        if (input.isEmpty()) {
            errors.add(ErrorItem.of("Vui lòng chọn hoặc quét ít nhất một thiết bị"));
        }

        List<String> serials = input.stream().filter(d -> d.thietBiId() == null && !Texts.blank(d.serialNumber()))
            .map(d -> Texts.serial(d.serialNumber())).toList();
        Map<String, ThietBi> bySerial = new HashMap<>();
        if (!serials.isEmpty()) {
            devices.findBySerialUpperIn(serials).forEach(t -> bySerial.put(Texts.serial(t.getSerialNumber()), t));
        }
        Map<Long, DongXuLy> byId = new LinkedHashMap<>();
        for (DongXuLy d : input) {
            Long id = d.thietBiId();
            if (id == null) {
                ThietBi t = bySerial.get(Texts.serial(d.serialNumber()));
                if (t == null) {
                    errors.add(ErrorItem.of("Serial " + Texts.orEmpty(d.serialNumber()) + " không có trong hệ thống"));
                    continue;
                }
                id = t.getId();
            }
            byId.put(id, d);
        }
        List<ThietBi> list = byId.isEmpty() ? List.of() : devices.findAllByIdForUpdate(byId.keySet());
        Set<String> hopLe = trangThaiHopLe(loai);
        for (ThietBi t : list) {
            if (!hopLe.contains(t.getTrangThai())) {
                errors.add(ErrorItem.of("Serial " + t.getSerialNumber() + " đang \"" + TrangThai.ten(t.getTrangThai())
                    + "\" - không phù hợp nghiệp vụ " + TEN_LOAI.get(loai).toLowerCase(Locale.ROOT)));
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chưa thể lập phiếu: " + errors.get(0).thongBao(), errors);
        }

        PhieuXuLy p = new PhieuXuLy();
        p.setLoai(loai);
        p.setMaPhieu(maSo.chungTu(TIEN_TO.get(loai), req.ngayXuLy(), receipts::existsByMaPhieu));
        p.setNgayXuLy(req.ngayXuLy());
        p.setDoiTac(Texts.clean(req.doiTac()));
        p.setSoBienBan(Texts.clean(req.soBienBan()));
        p.setGhiChu(Texts.clean(req.ghiChu()));
        p.setNguoiTao(kho.nguoiThucHien());
        p.setSoLuong(list.size());
        p.setNgayTao(LocalDateTime.now());
        PhieuXuLy saved = receipts.save(p);

        for (ThietBi t : list) {
            DongXuLy d = byId.get(t.getId());
            String den = switch (loai) {
                case PhieuXuLy.BAO_HONG -> TrangThai.HONG;
                case PhieuXuLy.GUI_BAO_HANH -> TrangThai.DANG_BAO_HANH;
                case PhieuXuLy.NHAN_BAO_HANH -> "HONG".equalsIgnoreCase(Texts.orEmpty(d.ketQua()).trim())
                    ? TrangThai.HONG : TrangThai.TRONG_KHO;
                default -> TrangThai.DA_THANH_LY;
            };
            ChiTietPhieuXuLy c = new ChiTietPhieuXuLy();
            c.setPhieuXuLyId(saved.getId());
            c.setThietBiId(t.getId());
            c.setSerialNumber(t.getSerialNumber());
            c.setTuTrangThai(t.getTrangThai());
            c.setDenTrangThai(den);
            c.setGhiChu(Texts.clean(d.ghiChu()));
            details.save(c);
            String ghiChu = TEN_LOAI.get(loai)
                + (saved.getDoiTac() == null ? "" : " | Đối tác: " + saved.getDoiTac())
                + (Texts.blank(d.ghiChu()) ? "" : " | " + d.ghiChu().trim());
            kho.chuyenTrangThai(t, den, loai, saved.getMaPhieu(), ghiChu);
        }
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach(String loai) {
        List<Map<String, Object>> out = new ArrayList<>();
        for (PhieuXuLy p : receipts.findAll(Sort.by(Sort.Direction.DESC, "ngayXuLy", "id"))) {
            if (!Texts.blank(loai) && !loai.equalsIgnoreCase(p.getLoai())) {
                continue;
            }
            out.add(toMap(p));
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> chiTiet(Long id) {
        PhieuXuLy p = receipts.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu"));
        DanhMucLookup.Refs refs = lookup.load();
        Map<String, Object> m = toMap(p);
        List<ChiTietPhieuXuLy> ct = details.findByPhieuXuLyId(id);
        Map<Long, ThietBi> tb = new HashMap<>();
        devices.findAllById(ct.stream().map(ChiTietPhieuXuLy::getThietBiId).filter(Objects::nonNull).toList())
            .forEach(t -> tb.put(t.getId(), t));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ChiTietPhieuXuLy c : ct) {
            ThietBi t = tb.get(c.getThietBiId());
            if (t == null) {
                continue;
            }
            Map<String, Object> r = lookup.thietBi(t, refs);
            r.put("tuTrangThai", c.getTuTrangThai());
            r.put("denTrangThai", c.getDenTrangThai());
            r.put("tenDenTrangThai", TrangThai.ten(c.getDenTrangThai()));
            r.put("ghiChuXuLy", c.getGhiChu());
            rows.add(r);
        }
        m.put("thietBi", rows);
        return m;
    }

    private Map<String, Object> toMap(PhieuXuLy p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("maPhieu", p.getMaPhieu());
        m.put("loai", p.getLoai());
        m.put("tenLoai", TEN_LOAI.getOrDefault(p.getLoai(), p.getLoai()));
        m.put("ngayXuLy", p.getNgayXuLy());
        m.put("doiTac", p.getDoiTac());
        m.put("soBienBan", p.getSoBienBan());
        m.put("nguoiTao", p.getNguoiTao());
        m.put("ghiChu", p.getGhiChu());
        m.put("soLuong", p.getSoLuong());
        m.put("ngayTao", p.getNgayTao());
        return m;
    }
}
