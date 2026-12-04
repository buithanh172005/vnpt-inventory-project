package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.ErrorItem;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.PhieuXuatRequest;
import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/** Xuat kho cap phat thiet bi cho nhan vien / don vi / lap dat khach hang. */
@Service
public class PhieuXuatService {

    private final PhieuXuatRepository receipts;
    private final ChiTietPhieuXuatRepository details;
    private final ThietBiRepository devices;
    private final LichSuGiaoDichRepository history;
    private final YeuCauCapPhatRepository requests;
    private final ChiTietYeuCauRepository requestItems;
    private final ModelThietBiRepository models;
    private final MaSoService maSo;
    private final KhoService kho;
    private final ThongBaoService thongBao;
    private final DanhMucLookup lookup;

    public PhieuXuatService(PhieuXuatRepository receipts, ChiTietPhieuXuatRepository details, ThietBiRepository devices,
                            LichSuGiaoDichRepository history, YeuCauCapPhatRepository requests,
                            ChiTietYeuCauRepository requestItems, ModelThietBiRepository models, MaSoService maSo,
                            KhoService kho, ThongBaoService thongBao, DanhMucLookup lookup) {
        this.receipts = receipts;
        this.details = details;
        this.devices = devices;
        this.history = history;
        this.requests = requests;
        this.requestItems = requestItems;
        this.models = models;
        this.maSo = maSo;
        this.kho = kho;
        this.thongBao = thongBao;
        this.lookup = lookup;
    }

    /** Gop danh sach ID va danh sach Serial quet duoc thanh danh sach ID, bao loi Serial khong ton tai. */
    List<Long> resolveIds(List<Long> ids, List<String> serials, List<ErrorItem> errors) {
        LinkedHashSet<Long> out = new LinkedHashSet<>();
        if (ids != null) {
            ids.stream().filter(Objects::nonNull).forEach(out::add);
        }
        if (serials != null && !serials.isEmpty()) {
            List<String> norm = serials.stream().map(Texts::serial).filter(s -> !Texts.blank(s)).distinct().toList();
            Map<String, ThietBi> found = new HashMap<>();
            if (!norm.isEmpty()) {
                devices.findBySerialUpperIn(norm).forEach(t -> found.put(Texts.serial(t.getSerialNumber()), t));
            }
            for (String s : norm) {
                ThietBi t = found.get(s);
                if (t == null) {
                    errors.add(ErrorItem.of("Serial " + s + " không có trong hệ thống"));
                } else {
                    out.add(t.getId());
                }
            }
        }
        return new ArrayList<>(out);
    }

    @Transactional
    public PhieuXuat taoPhieu(PhieuXuatRequest req) {
        List<ErrorItem> errors = new ArrayList<>();
        if (req.ngayXuat() == null) {
            errors.add(ErrorItem.of("Vui lòng chọn ngày xuất"));
        } else if (req.ngayXuat().isAfter(LocalDate.now())) {
            errors.add(ErrorItem.of("Ngày xuất không được sau ngày hôm nay"));
        }
        if (Texts.blank(req.nguoiNhan())) {
            errors.add(ErrorItem.of("Vui lòng nhập người nhận"));
        }
        if (Texts.blank(req.boPhan())) {
            errors.add(ErrorItem.of("Vui lòng nhập bộ phận / đơn vị nhận"));
        }
        List<Long> ids = resolveIds(req.thietBiIds(), req.serials(), errors);
        if (ids.isEmpty() && errors.isEmpty()) {
            errors.add(ErrorItem.of("Phiếu xuất phải có ít nhất một thiết bị"));
        }

        List<ThietBi> list = ids.isEmpty() ? List.of() : devices.findAllByIdForUpdate(ids);
        if (list.size() != ids.size()) {
            errors.add(ErrorItem.of("Có thiết bị không tồn tại hoặc vừa bị xóa"));
        }
        for (ThietBi t : list) {
            if (!TrangThai.TRONG_KHO.equals(t.getTrangThai())) {
                errors.add(ErrorItem.of("Serial " + t.getSerialNumber() + " đang ở trạng thái \""
                    + TrangThai.ten(t.getTrangThai()) + "\", không thể xuất"));
            }
        }

        YeuCauCapPhat yc = null;
        if (req.yeuCauId() != null) {
            yc = requests.findById(req.yeuCauId()).orElse(null);
            if (yc == null) {
                errors.add(ErrorItem.of("Yêu cầu cấp phát không tồn tại"));
            } else if (!TrangThai.YC_DA_DUYET.equals(yc.getTrangThai())) {
                errors.add(ErrorItem.of("Yêu cầu " + yc.getMaYeuCau() + " chưa được duyệt hoặc đã xử lý"));
            } else {
                // Thiet bi xuat phai dung model va khong vuot so luong da duyet
                Map<Long, Integer> duyet = new HashMap<>();
                requestItems.findByYeuCauId(yc.getId()).forEach(c -> duyet.merge(c.getModelId(), c.getSoLuong(), Integer::sum));
                Map<Long, Integer> chon = new HashMap<>();
                for (ThietBi t : list) {
                    if (t.getModelId() == null || !duyet.containsKey(t.getModelId())) {
                        errors.add(ErrorItem.of("Serial " + t.getSerialNumber() + " không thuộc model trong yêu cầu "
                            + yc.getMaYeuCau()));
                    } else {
                        chon.merge(t.getModelId(), 1, Integer::sum);
                    }
                }
                Map<Long, String> tenModel = new HashMap<>();
                models.findAllById(chon.keySet()).forEach(m -> tenModel.put(m.getId(), m.getTenModel()));
                chon.forEach((modelId, sl) -> {
                    if (sl > duyet.get(modelId)) {
                        errors.add(ErrorItem.of(tenModel.getOrDefault(modelId, "Model") + ": chọn " + sl
                            + " nhưng yêu cầu chỉ duyệt " + duyet.get(modelId)));
                    }
                });
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chưa thể lập phiếu xuất: " + errors.get(0).thongBao()
                + (errors.size() > 1 ? " (và " + (errors.size() - 1) + " lỗi khác)" : ""), errors);
        }

        PhieuXuat p = new PhieuXuat();
        p.setMaPhieu(maSo.chungTu("PX", req.ngayXuat(), receipts::existsByMaPhieu));
        p.setNgayXuat(req.ngayXuat());
        p.setNguoiNhan(req.nguoiNhan().trim());
        p.setBoPhan(req.boPhan().trim());
        p.setMucDich(Texts.clean(req.mucDich()));
        p.setKhachHang(Texts.clean(req.khachHang()));
        p.setGhiChu(Texts.clean(req.ghiChu()));
        p.setYeuCauId(yc == null ? null : yc.getId());
        p.setNguoiTao(kho.nguoiThucHien());
        p.setSoLuong(list.size());
        p.setTrangThai(TrangThai.PHIEU_HOAN_THANH);
        p.setNgayTao(LocalDateTime.now());
        PhieuXuat saved = receipts.save(p);

        String ghiChu = "Cấp phát cho " + saved.getNguoiNhan() + " - " + saved.getBoPhan()
            + (saved.getKhachHang() == null ? "" : " | KH: " + saved.getKhachHang());
        for (ThietBi t : list) {
            details.save(new ChiTietPhieuXuat(saved.getId(), t.getId(), t.getSerialNumber()));
            t.setNguoiDangGiu(saved.getNguoiNhan());
            t.setDonViSuDung(saved.getBoPhan());
            kho.chuyenTrangThai(t, TrangThai.DA_CAP_PHAT, TrangThai.GD_XUAT, saved.getMaPhieu(), ghiChu);
        }
        if (yc != null) {
            yc.setTrangThai(TrangThai.YC_DA_XUAT);
            yc.setPhieuXuatId(saved.getId());
            requests.save(yc);
            thongBao.guiNguoi(yc.getNguoiYeuCau(), "YEU_CAU", ThongBaoService.SUCCESS,
                "Yêu cầu " + yc.getMaYeuCau() + " đã được xuất kho",
                "Phiếu xuất " + saved.getMaPhieu() + " gồm " + list.size() + " thiết bị. Vui lòng đến kho nhận.",
                "yeu-cau");
        }
        return saved;
    }

    /** Huy phieu xuat: thiet bi quay ve kho neu chua phat sinh nghiep vu nao khac sau khi xuat. */
    @Transactional
    public PhieuXuat huy(Long id, String lyDo) {
        if (Texts.blank(lyDo)) {
            throw ApiException.badRequest("Vui lòng nhập lý do hủy phiếu");
        }
        PhieuXuat p = receipts.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu xuất"));
        if (TrangThai.PHIEU_DA_HUY.equals(p.getTrangThai())) {
            throw ApiException.conflict("Phiếu " + p.getMaPhieu() + " đã bị hủy trước đó");
        }
        List<Long> ids = details.findByPhieuXuatId(id).stream().map(ChiTietPhieuXuat::getThietBiId).toList();
        List<ThietBi> list = ids.isEmpty() ? List.of() : devices.findAllByIdForUpdate(ids);
        List<ErrorItem> errors = new ArrayList<>();
        for (ThietBi t : list) {
            Optional<LichSuGiaoDich> last = history.findFirstByThietBiIdOrderByThoiGianDescIdDesc(t.getId());
            boolean ok = TrangThai.DA_CAP_PHAT.equals(t.getTrangThai()) && last.isPresent()
                && TrangThai.GD_XUAT.equals(last.get().getLoaiGiaoDich())
                && p.getMaPhieu().equals(last.get().getMaPhieu());
            if (!ok) {
                errors.add(ErrorItem.of("Serial " + t.getSerialNumber() + " đã phát sinh nghiệp vụ sau phiếu xuất"));
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.CONFLICT, "Không thể hủy phiếu xuất " + p.getMaPhieu(), errors);
        }
        for (ThietBi t : list) {
            t.setNguoiDangGiu(null);
            t.setDonViSuDung(null);
            kho.chuyenTrangThai(t, TrangThai.TRONG_KHO, TrangThai.GD_HUY_PHIEU, p.getMaPhieu(),
                "Hủy phiếu xuất " + p.getMaPhieu() + ": " + lyDo.trim());
        }
        if (p.getYeuCauId() != null) {
            requests.findById(p.getYeuCauId()).ifPresent(yc -> {
                yc.setTrangThai(TrangThai.YC_DA_DUYET);
                yc.setPhieuXuatId(null);
                requests.save(yc);
            });
        }
        p.setTrangThai(TrangThai.PHIEU_DA_HUY);
        p.setLyDoHuy(lyDo.trim() + " — " + kho.nguoiThucHien());
        return receipts.save(p);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach() {
        Map<Long, Long> counts = new HashMap<>();
        details.countGroupByPhieu().forEach(r -> counts.put((Long) r[0], (Long) r[1]));
        Map<Long, String> maYeuCau = new HashMap<>();
        requests.findAll().forEach(y -> maYeuCau.put(y.getId(), y.getMaYeuCau()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (PhieuXuat p : receipts.findAll(Sort.by(Sort.Direction.DESC, "ngayXuat", "id"))) {
            Map<String, Object> m = toMap(p);
            if (p.getSoLuong() == null) {
                m.put("soLuong", counts.getOrDefault(p.getId(), 0L));
            }
            m.put("maYeuCau", p.getYeuCauId() == null ? null : maYeuCau.get(p.getYeuCauId()));
            out.add(m);
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> chiTiet(Long id) {
        PhieuXuat p = receipts.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu xuất"));
        DanhMucLookup.Refs refs = lookup.load();
        Map<String, Object> m = toMap(p);
        if (p.getYeuCauId() != null) {
            requests.findById(p.getYeuCauId()).ifPresent(y -> m.put("maYeuCau", y.getMaYeuCau()));
        }
        List<ChiTietPhieuXuat> ct = details.findByPhieuXuatId(id);
        Map<Long, ThietBi> tb = new HashMap<>();
        devices.findAllById(ct.stream().map(ChiTietPhieuXuat::getThietBiId).toList()).forEach(t -> tb.put(t.getId(), t));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ChiTietPhieuXuat c : ct) {
            ThietBi t = tb.get(c.getThietBiId());
            if (t != null) {
                rows.add(lookup.thietBi(t, refs));
            }
        }
        m.put("soLuong", rows.size());
        m.put("thietBi", rows);
        return m;
    }

    private Map<String, Object> toMap(PhieuXuat p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("maPhieu", p.getMaPhieu());
        m.put("ngayXuat", p.getNgayXuat());
        m.put("nguoiNhan", p.getNguoiNhan());
        m.put("boPhan", p.getBoPhan());
        m.put("mucDich", p.getMucDich());
        m.put("khachHang", p.getKhachHang());
        m.put("yeuCauId", p.getYeuCauId());
        m.put("nguoiTao", p.getNguoiTao());
        m.put("ghiChu", p.getGhiChu());
        m.put("soLuong", p.getSoLuong());
        m.put("trangThai", p.getTrangThai() == null ? TrangThai.PHIEU_HOAN_THANH : p.getTrangThai());
        m.put("lyDoHuy", p.getLyDoHuy());
        m.put("ngayTao", p.getNgayTao());
        return m;
    }
}
