package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.ErrorItem;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.DongThuHoi;
import com.vnpt.inventory.dto.Requests.PhieuThuHoiRequest;
import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Thu hoi thiet bi da cap phat ve kho. Moi thiet bi ghi nhan tinh trang:
 * TOT -> ve "Trong kho" de tai su dung, HONG -> "Hong - cho xu ly" (gui bao hanh / thanh ly).
 */
@Service
public class PhieuThuHoiService {

    public static final String TOT = "TOT";
    public static final String HONG = "HONG";

    private final PhieuThuHoiRepository receipts;
    private final ChiTietPhieuThuHoiRepository details;
    private final ThietBiRepository devices;
    private final MaSoService maSo;
    private final KhoService kho;
    private final ThongBaoService thongBao;
    private final DanhMucLookup lookup;

    public PhieuThuHoiService(PhieuThuHoiRepository receipts, ChiTietPhieuThuHoiRepository details,
                              ThietBiRepository devices, MaSoService maSo, KhoService kho,
                              ThongBaoService thongBao, DanhMucLookup lookup) {
        this.receipts = receipts;
        this.details = details;
        this.devices = devices;
        this.maSo = maSo;
        this.kho = kho;
        this.thongBao = thongBao;
        this.lookup = lookup;
    }

    @Transactional
    public PhieuThuHoi taoPhieu(PhieuThuHoiRequest req) {
        List<ErrorItem> errors = new ArrayList<>();
        if (req.ngayThuHoi() == null) {
            errors.add(ErrorItem.of("Vui lòng chọn ngày thu hồi"));
        } else if (req.ngayThuHoi().isAfter(LocalDate.now())) {
            errors.add(ErrorItem.of("Ngày thu hồi không được sau ngày hôm nay"));
        }
        List<DongThuHoi> input = req.thietBi() == null ? List.of() : req.thietBi();
        if (input.isEmpty()) {
            errors.add(ErrorItem.of("Vui lòng chọn hoặc quét ít nhất một thiết bị"));
        }

        // Xac dinh thiet bi theo ID hoac Serial
        Map<Long, DongThuHoi> byId = new LinkedHashMap<>();
        List<String> serials = input.stream().filter(d -> d.thietBiId() == null && !Texts.blank(d.serialNumber()))
            .map(d -> Texts.serial(d.serialNumber())).toList();
        Map<String, ThietBi> bySerial = new HashMap<>();
        if (!serials.isEmpty()) {
            devices.findBySerialUpperIn(serials).forEach(t -> bySerial.put(Texts.serial(t.getSerialNumber()), t));
        }
        for (DongThuHoi d : input) {
            Long id = d.thietBiId();
            if (id == null) {
                ThietBi t = bySerial.get(Texts.serial(d.serialNumber()));
                if (t == null) {
                    errors.add(ErrorItem.of("Serial " + Texts.orEmpty(d.serialNumber()) + " không có trong hệ thống"));
                    continue;
                }
                id = t.getId();
            }
            if (byId.containsKey(id)) {
                errors.add(ErrorItem.of("Thiết bị bị chọn trùng trong phiếu"));
            }
            String tt = Texts.blank(d.tinhTrang()) ? TOT : d.tinhTrang().trim().toUpperCase(Locale.ROOT);
            if (!TOT.equals(tt) && !HONG.equals(tt)) {
                errors.add(ErrorItem.of("Tình trạng thiết bị chỉ nhận TOT hoặc HONG"));
            }
            byId.put(id, new DongThuHoi(id, d.serialNumber(), tt, d.ghiChu()));
        }
        List<ThietBi> list = byId.isEmpty() ? List.of() : devices.findAllByIdForUpdate(byId.keySet());
        if (list.size() != byId.size()) {
            errors.add(ErrorItem.of("Có thiết bị không tồn tại"));
        }
        for (ThietBi t : list) {
            if (!TrangThai.DA_CAP_PHAT.equals(t.getTrangThai())) {
                errors.add(ErrorItem.of("Serial " + t.getSerialNumber() + " đang ở trạng thái \""
                    + TrangThai.ten(t.getTrangThai()) + "\" - chỉ thu hồi được thiết bị đã cấp phát"));
            }
        }
        String nguoiTra = Texts.clean(req.nguoiTra());
        if (nguoiTra == null && !list.isEmpty()) {
            nguoiTra = list.get(0).getNguoiDangGiu();
        }
        if (nguoiTra == null) {
            errors.add(ErrorItem.of("Vui lòng nhập người trả thiết bị"));
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chưa thể lập phiếu thu hồi: " + errors.get(0).thongBao(), errors);
        }

        String boPhan = Texts.clean(req.boPhan());
        if (boPhan == null) {
            boPhan = list.get(0).getDonViSuDung();
        }
        long soHong = byId.values().stream().filter(d -> HONG.equals(d.tinhTrang())).count();

        PhieuThuHoi p = new PhieuThuHoi();
        p.setMaPhieu(maSo.chungTu("TH", req.ngayThuHoi(), receipts::existsByMaPhieu));
        p.setNgayThuHoi(req.ngayThuHoi());
        p.setNguoiTra(nguoiTra);
        p.setBoPhan(boPhan);
        p.setLyDo(Texts.clean(req.lyDo()));
        p.setGhiChu(Texts.clean(req.ghiChu()));
        p.setNguoiTiepNhan(kho.nguoiThucHien());
        p.setSoLuong(list.size());
        p.setSoLuongHong((int) soHong);
        p.setNgayTao(LocalDateTime.now());
        PhieuThuHoi saved = receipts.save(p);

        for (ThietBi t : list) {
            DongThuHoi d = byId.get(t.getId());
            ChiTietPhieuThuHoi c = new ChiTietPhieuThuHoi();
            c.setPhieuThuHoiId(saved.getId());
            c.setThietBiId(t.getId());
            c.setSerialNumber(t.getSerialNumber());
            c.setTinhTrang(d.tinhTrang());
            c.setGhiChu(Texts.clean(d.ghiChu()));
            details.save(c);
            String nguoiGiuCu = t.getNguoiDangGiu();
            t.setNguoiDangGiu(null);
            t.setDonViSuDung(null);
            String den = HONG.equals(d.tinhTrang()) ? TrangThai.HONG : TrangThai.TRONG_KHO;
            kho.chuyenTrangThai(t, den, TrangThai.GD_THU_HOI, saved.getMaPhieu(),
                "Thu hồi từ " + Texts.orEmpty(nguoiGiuCu) + (HONG.equals(d.tinhTrang()) ? " | Tình trạng: HỎNG" : " | Tình trạng: tốt")
                    + (Texts.blank(d.ghiChu()) ? "" : " | " + d.ghiChu().trim()));
        }
        if (soHong > 0) {
            thongBao.guiVaiTro("THIET_BI_HONG", ThongBaoService.WARNING,
                soHong + " thiết bị hỏng vừa được thu hồi",
                "Phiếu " + saved.getMaPhieu() + " ghi nhận " + soHong + " thiết bị hỏng. Cần lập phiếu gửi bảo hành hoặc thanh lý.",
                "xu-ly", TaiKhoan.MANAGER, TaiKhoan.WAREHOUSE);
        }
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach() {
        Map<Long, Long> counts = new HashMap<>();
        details.countGroupByPhieu().forEach(r -> counts.put((Long) r[0], (Long) r[1]));
        List<Map<String, Object>> out = new ArrayList<>();
        for (PhieuThuHoi p : receipts.findAll(Sort.by(Sort.Direction.DESC, "ngayThuHoi", "id"))) {
            Map<String, Object> m = toMap(p);
            if (p.getSoLuong() == null) {
                m.put("soLuong", counts.getOrDefault(p.getId(), 0L));
            }
            out.add(m);
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> chiTiet(Long id) {
        PhieuThuHoi p = receipts.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu thu hồi"));
        DanhMucLookup.Refs refs = lookup.load();
        Map<String, Object> m = toMap(p);
        List<ChiTietPhieuThuHoi> ct = details.findByPhieuThuHoiId(id);
        Map<Long, ThietBi> tb = new HashMap<>();
        devices.findAllById(ct.stream().map(ChiTietPhieuThuHoi::getThietBiId).filter(Objects::nonNull).toList())
            .forEach(t -> tb.put(t.getId(), t));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ChiTietPhieuThuHoi c : ct) {
            ThietBi t = tb.get(c.getThietBiId());
            if (t == null) {
                continue;
            }
            Map<String, Object> r = lookup.thietBi(t, refs);
            r.put("tinhTrangThuHoi", c.getTinhTrang() == null ? TOT : c.getTinhTrang());
            r.put("ghiChuThuHoi", c.getGhiChu());
            rows.add(r);
        }
        m.put("soLuong", rows.size());
        m.put("thietBi", rows);
        return m;
    }

    private Map<String, Object> toMap(PhieuThuHoi p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("maPhieu", p.getMaPhieu());
        m.put("ngayThuHoi", p.getNgayThuHoi());
        m.put("nguoiTra", p.getNguoiTra());
        m.put("boPhan", p.getBoPhan());
        m.put("lyDo", p.getLyDo());
        m.put("nguoiTiepNhan", p.getNguoiTiepNhan());
        m.put("ghiChu", p.getGhiChu());
        m.put("soLuong", p.getSoLuong());
        m.put("soLuongHong", p.getSoLuongHong() == null ? 0 : p.getSoLuongHong());
        m.put("ngayTao", p.getNgayTao());
        return m;
    }
}
