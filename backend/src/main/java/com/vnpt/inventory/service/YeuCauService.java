package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.ErrorItem;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.DongDonLapDat;
import com.vnpt.inventory.dto.Requests.DonLapDatRequest;
import com.vnpt.inventory.dto.Requests.DongYeuCau;
import com.vnpt.inventory.dto.Requests.YeuCauRequest;
import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Yeu cau cap phat: Ky thuat vien lap -> Truong kho duyet / tu choi -> Thu kho xuat kho theo yeu cau.
 */
@Service
public class YeuCauService {

    private final YeuCauCapPhatRepository repo;
    private final ChiTietYeuCauRepository items;
    private final ModelThietBiRepository models;
    private final ThietBiRepository devices;
    private final PhieuXuatRepository exports;
    private final MaSoService maSo;
    private final ThongBaoService thongBao;
    private final TuDongHoaConfig config;
    private final TaiKhoanRepository users;

    public YeuCauService(YeuCauCapPhatRepository repo, ChiTietYeuCauRepository items, ModelThietBiRepository models,
                         ThietBiRepository devices, PhieuXuatRepository exports, MaSoService maSo,
                         ThongBaoService thongBao, TuDongHoaConfig config, TaiKhoanRepository users) {
        this.config = config;
        this.users = users;
        this.repo = repo;
        this.items = items;
        this.models = models;
        this.devices = devices;
        this.exports = exports;
        this.maSo = maSo;
        this.thongBao = thongBao;
    }

    private Map<Long, Long> tonKhoTheoModel() {
        Map<Long, Long> ton = new HashMap<>();
        devices.countByModelWithTrangThai(TrangThai.TRONG_KHO).forEach(r -> ton.put((Long) r[0], (Long) r[1]));
        return ton;
    }

    @Transactional
    public YeuCauCapPhat tao(YeuCauRequest req, TaiKhoan user) {
        List<ErrorItem> errors = new ArrayList<>();
        if (Texts.blank(req.boPhan()) && Texts.blank(user.getBoPhan())) {
            errors.add(ErrorItem.of("Vui lòng nhập bộ phận / đơn vị"));
        }
        if (Texts.blank(req.mucDich())) {
            errors.add(ErrorItem.of("Vui lòng chọn mục đích sử dụng"));
        }
        if (req.ngayCan() != null && req.ngayCan().isBefore(LocalDate.now())) {
            errors.add(ErrorItem.of("Ngày cần không được trước hôm nay"));
        }
        List<DongYeuCau> ct = req.chiTiet() == null ? List.of() : req.chiTiet();
        Map<Long, Integer> gop = new LinkedHashMap<>();
        for (int i = 0; i < ct.size(); i++) {
            DongYeuCau d = ct.get(i);
            if (d == null || d.modelId() == null) {
                errors.add(ErrorItem.row(i + 1, "modelId", "Chưa chọn thiết bị"));
                continue;
            }
            if (d.soLuong() == null || d.soLuong() <= 0 || d.soLuong() > 500) {
                errors.add(ErrorItem.row(i + 1, "soLuong", "Số lượng phải từ 1 đến 500"));
                continue;
            }
            if (!models.existsById(d.modelId())) {
                errors.add(ErrorItem.row(i + 1, "modelId", "Model không tồn tại"));
                continue;
            }
            gop.merge(d.modelId(), d.soLuong(), Integer::sum);
        }
        if (gop.isEmpty() && errors.isEmpty()) {
            errors.add(ErrorItem.of("Yêu cầu phải có ít nhất một dòng thiết bị"));
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chưa thể gửi yêu cầu: " + errors.get(0).thongBao(), errors);
        }
        YeuCauCapPhat y = new YeuCauCapPhat();
        y.setMaYeuCau(maSo.chungTu("YC", LocalDate.now(), repo::existsByMaYeuCau));
        y.setNguoiYeuCau(user.getTenDangNhap());
        y.setHoTenNguoiYeuCau(user.tenHienThi());
        y.setBoPhan(Texts.blank(req.boPhan()) ? user.getBoPhan() : req.boPhan().trim());
        y.setMucDich(req.mucDich().trim());
        y.setKhachHang(Texts.clean(req.khachHang()));
        y.setNgayCan(req.ngayCan());
        y.setGhiChu(Texts.clean(req.ghiChu()));
        y.setTrangThai(TrangThai.YC_CHO_DUYET);
        y.setNgayTao(LocalDateTime.now());
        YeuCauCapPhat saved = repo.save(y);
        gop.forEach((modelId, sl) -> items.save(new ChiTietYeuCau(saved.getId(), modelId, sl)));
        int tong = gop.values().stream().mapToInt(Integer::intValue).sum();
        thongBao.guiVaiTro("YEU_CAU", ThongBaoService.INFO,
            "Yêu cầu cấp phát mới " + saved.getMaYeuCau(),
            saved.getHoTenNguoiYeuCau() + " (" + Texts.orEmpty(saved.getBoPhan()) + ") đề nghị cấp " + tong
                + " thiết bị. Mục đích: " + saved.getMucDich() + ".",
            "yeu-cau", TaiKhoan.MANAGER, TaiKhoan.ADMIN);
        return saved;
    }

    @Transactional
    public YeuCauCapPhat duyet(Long id, String ghiChu, TaiKhoan user) {
        YeuCauCapPhat y = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        if (!TrangThai.YC_CHO_DUYET.equals(y.getTrangThai())) {
            throw ApiException.conflict("Yêu cầu " + y.getMaYeuCau() + " không ở trạng thái chờ duyệt");
        }
        y.setTrangThai(TrangThai.YC_DA_DUYET);
        y.setNguoiDuyet(user.tenHienThi());
        y.setNgayDuyet(LocalDateTime.now());
        y.setGhiChuDuyet(Texts.clean(ghiChu));
        repo.save(y);
        thongBao.guiNguoi(y.getNguoiYeuCau(), "YEU_CAU", ThongBaoService.SUCCESS,
            "Yêu cầu " + y.getMaYeuCau() + " đã được duyệt",
            "Người duyệt: " + user.tenHienThi() + ". Thủ kho sẽ xuất thiết bị cho bạn.", "yeu-cau");
        thongBao.guiVaiTro("YEU_CAU", ThongBaoService.INFO,
            "Cần xuất kho theo yêu cầu " + y.getMaYeuCau(),
            "Yêu cầu của " + y.getHoTenNguoiYeuCau() + " đã được duyệt, vui lòng lập phiếu xuất.", "phieu-xuat",
            TaiKhoan.WAREHOUSE);
        return y;
    }

    @Transactional
    public YeuCauCapPhat tuChoi(Long id, String lyDo, TaiKhoan user) {
        if (Texts.blank(lyDo)) {
            throw ApiException.badRequest("Vui lòng nhập lý do từ chối");
        }
        YeuCauCapPhat y = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        if (!TrangThai.YC_CHO_DUYET.equals(y.getTrangThai())) {
            throw ApiException.conflict("Yêu cầu " + y.getMaYeuCau() + " không ở trạng thái chờ duyệt");
        }
        y.setTrangThai(TrangThai.YC_TU_CHOI);
        y.setNguoiDuyet(user.tenHienThi());
        y.setNgayDuyet(LocalDateTime.now());
        y.setGhiChuDuyet(lyDo.trim());
        repo.save(y);
        thongBao.guiNguoi(y.getNguoiYeuCau(), "YEU_CAU", ThongBaoService.ERROR,
            "Yêu cầu " + y.getMaYeuCau() + " bị từ chối", "Lý do: " + lyDo.trim(), "yeu-cau");
        return y;
    }

    @Transactional
    public YeuCauCapPhat huy(Long id, TaiKhoan user) {
        YeuCauCapPhat y = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        boolean laChu = user.getTenDangNhap().equals(y.getNguoiYeuCau());
        boolean quanLy = TaiKhoan.ADMIN.equals(user.getVaiTro()) || TaiKhoan.MANAGER.equals(user.getVaiTro());
        if (!laChu && !quanLy) {
            throw ApiException.forbidden("Bạn chỉ được hủy yêu cầu do mình lập");
        }
        if (!TrangThai.YC_CHO_DUYET.equals(y.getTrangThai()) && !TrangThai.YC_DA_DUYET.equals(y.getTrangThai())) {
            throw ApiException.conflict("Yêu cầu đã xử lý xong, không thể hủy");
        }
        y.setTrangThai(TrangThai.YC_DA_HUY);
        return repo.save(y);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach(TaiKhoan user, String trangThai) {
        boolean chiCuaToi = TaiKhoan.TECHNICIAN.equals(user.getVaiTro());
        List<YeuCauCapPhat> list = chiCuaToi
            ? repo.findByNguoiYeuCauOrderByNgayTaoDesc(user.getTenDangNhap())
            : repo.findAll(Sort.by(Sort.Direction.DESC, "ngayTao"));
        if (!Texts.blank(trangThai)) {
            list = list.stream().filter(y -> trangThai.equals(y.getTrangThai())).toList();
        }
        Map<Long, List<ChiTietYeuCau>> ct = new HashMap<>();
        if (!list.isEmpty()) {
            items.findByYeuCauIdIn(list.stream().map(YeuCauCapPhat::getId).toList())
                .forEach(c -> ct.computeIfAbsent(c.getYeuCauId(), k -> new ArrayList<>()).add(c));
        }
        Map<Long, ModelThietBi> modelMap = new HashMap<>();
        models.findAll().forEach(m -> modelMap.put(m.getId(), m));
        Map<Long, Long> ton = tonKhoTheoModel();
        Map<Long, String> maPhieuXuat = new HashMap<>();
        List<Long> pxIds = list.stream().map(YeuCauCapPhat::getPhieuXuatId).filter(Objects::nonNull).toList();
        if (!pxIds.isEmpty()) {
            exports.findAllById(pxIds).forEach(p -> maPhieuXuat.put(p.getId(), p.getMaPhieu()));
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (YeuCauCapPhat y : list) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", y.getId());
            m.put("maYeuCau", y.getMaYeuCau());
            m.put("nguoiYeuCau", y.getNguoiYeuCau());
            m.put("hoTenNguoiYeuCau", y.getHoTenNguoiYeuCau());
            m.put("boPhan", y.getBoPhan());
            m.put("mucDich", y.getMucDich());
            m.put("khachHang", y.getKhachHang());
            m.put("ngayCan", y.getNgayCan());
            m.put("ghiChu", y.getGhiChu());
            m.put("trangThai", y.getTrangThai());
            m.put("nguoiDuyet", y.getNguoiDuyet());
            m.put("ngayDuyet", y.getNgayDuyet());
            m.put("ghiChuDuyet", y.getGhiChuDuyet());
            m.put("phieuXuatId", y.getPhieuXuatId());
            m.put("maPhieuXuat", y.getPhieuXuatId() == null ? null : maPhieuXuat.get(y.getPhieuXuatId()));
            m.put("ngayTao", y.getNgayTao());
            m.put("maThamChieu", y.getMaThamChieu());
            List<Map<String, Object>> rows = new ArrayList<>();
            int tong = 0;
            boolean duHang = true;
            for (ChiTietYeuCau c : ct.getOrDefault(y.getId(), List.of())) {
                ModelThietBi md = modelMap.get(c.getModelId());
                long tonKho = ton.getOrDefault(c.getModelId(), 0L);
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("modelId", c.getModelId());
                r.put("maModel", md == null ? null : md.getMaModel());
                r.put("tenModel", md == null ? "(model đã xóa)" : md.getTenModel());
                r.put("loaiThietBi", md == null ? null : md.getLoaiThietBi());
                r.put("soLuong", c.getSoLuong());
                r.put("tonKho", tonKho);
                rows.add(r);
                tong += c.getSoLuong();
                if (tonKho < c.getSoLuong()) {
                    duHang = false;
                }
            }
            m.put("chiTiet", rows);
            m.put("tongSoLuong", tong);
            m.put("duHang", duHang);
            out.add(m);
        }
        return out;
    }

    // ============================================================ Tich hop: don lap dat tu he thong dich vu
    /** So luong da duyet nhung chua xuat (dang giu cho) theo model - de tu duyet khong vuot ton thuc te. */
    private Map<Long, Long> dangGiuCho() {
        List<Long> ids = repo.findAll().stream().filter(y -> TrangThai.YC_DA_DUYET.equals(y.getTrangThai()))
            .map(YeuCauCapPhat::getId).toList();
        Map<Long, Long> m = new HashMap<>();
        if (!ids.isEmpty()) {
            items.findByYeuCauIdIn(ids).forEach(c -> m.merge(c.getModelId(), (long) c.getSoLuong(), Long::sum));
        }
        return m;
    }

    /**
     * Don lap dat (vd: khach dang ky FiberVNN) -> tu tao yeu cau cap phat.
     * Tu duyet khi: bat che do tu duyet, tong so luong trong dinh muc va ton kho (tru phan dang giu cho) du.
     * Nguoc lai -> cho Truong kho duyet tay (ngoai le).
     */
    @Transactional
    public Map<String, Object> tuDonLapDat(DonLapDatRequest req) {
        String maDon = req.maDon() == null ? "" : req.maDon().trim().toUpperCase(Locale.ROOT);
        if (maDon.isEmpty()) {
            throw ApiException.badRequest("Thiếu mã đơn lắp đặt (maDon)");
        }
        Optional<YeuCauCapPhat> cu = repo.findFirstByMaThamChieu(maDon);
        if (cu.isPresent()) {
            Map<String, Object> m = ketQuaDon(cu.get());
            m.put("daTonTai", true);
            return m;
        }
        List<ErrorItem> errors = new ArrayList<>();
        Map<String, ModelThietBi> byCode = new HashMap<>();
        models.findAll().forEach(md -> byCode.put(md.getMaModel().toUpperCase(Locale.ROOT), md));
        Map<Long, Integer> gop = new LinkedHashMap<>();
        List<DongDonLapDat> tb = req.thietBi() == null ? List.of() : req.thietBi();
        for (int i = 0; i < tb.size(); i++) {
            DongDonLapDat d = tb.get(i);
            ModelThietBi md = d == null || d.maModel() == null ? null : byCode.get(d.maModel().trim().toUpperCase(Locale.ROOT));
            if (md == null) {
                errors.add(ErrorItem.row(i + 1, "maModel", "Model " + (d == null ? "" : Texts.orEmpty(d.maModel())) + " không có trong danh mục kho"));
            } else if (d.soLuong() == null || d.soLuong() <= 0 || d.soLuong() > 500) {
                errors.add(ErrorItem.row(i + 1, "soLuong", "Số lượng phải từ 1 đến 500"));
            } else {
                gop.merge(md.getId(), d.soLuong(), Integer::sum);
            }
        }
        if (gop.isEmpty() && errors.isEmpty()) {
            errors.add(ErrorItem.of("Đơn lắp đặt không có thiết bị nào"));
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn lắp đặt không hợp lệ: " + errors.get(0).thongBao(), errors);
        }
        TaiKhoan ktv = Texts.blank(req.kyThuatVien()) ? null : users.findByTenDangNhap(req.kyThuatVien().trim()).orElse(null);
        YeuCauCapPhat y = new YeuCauCapPhat();
        y.setMaYeuCau(maSo.chungTu("YC", LocalDate.now(), repo::existsByMaYeuCau));
        y.setMaThamChieu(maDon);
        y.setNguoiYeuCau(ktv != null ? ktv.getTenDangNhap() : "he-thong-lap-dat");
        y.setHoTenNguoiYeuCau(ktv != null ? ktv.tenHienThi() : "Hệ thống quản lý lắp đặt");
        y.setBoPhan(!Texts.blank(req.boPhan()) ? req.boPhan().trim() : (ktv != null ? ktv.getBoPhan() : "Trung tâm Viễn thông Kiến An"));
        y.setMucDich("Lắp đặt cho khách hàng" + (Texts.blank(req.goiCuoc()) ? "" : " - gói " + req.goiCuoc().trim()));
        y.setKhachHang(Texts.clean(req.khachHang()));
        y.setNgayCan(req.ngayHen());
        y.setGhiChu("Đơn lắp đặt " + maDon + (Texts.blank(req.diaChi()) ? "" : " - địa chỉ: " + req.diaChi().trim()));
        y.setTrangThai(TrangThai.YC_CHO_DUYET);
        y.setNgayTao(LocalDateTime.now());
        YeuCauCapPhat saved = repo.save(y);
        gop.forEach((modelId, sl) -> items.save(new ChiTietYeuCau(saved.getId(), modelId, sl)));

        int tong = gop.values().stream().mapToInt(Integer::intValue).sum();
        Map<Long, Long> ton = tonKhoTheoModel();
        Map<Long, Long> giu = dangGiuCho();
        List<String> thieu = new ArrayList<>();
        Map<Long, ModelThietBi> byId = new HashMap<>();
        byCode.values().forEach(md -> byId.put(md.getId(), md));
        gop.forEach((modelId, sl) -> {
            long kha = ton.getOrDefault(modelId, 0L) - giu.getOrDefault(modelId, 0L);
            if (kha < sl) {
                thieu.add(byId.get(modelId).getMaModel() + " (cần " + sl + ", khả dụng " + Math.max(kha, 0) + ")");
            }
        });
        String lyDo;
        if (!config.tuDongDuyet()) {
            lyDo = "Chế độ tự duyệt đang tắt";
        } else if (tong > config.dinhMucTuDuyet()) {
            lyDo = "Vượt định mức tự duyệt (" + tong + " > " + config.dinhMucTuDuyet() + " thiết bị/đơn)";
        } else if (!thieu.isEmpty()) {
            lyDo = "Không đủ hàng khả dụng: " + String.join(", ", thieu);
        } else {
            lyDo = null;
        }
        if (lyDo == null) {
            saved.setTrangThai(TrangThai.YC_DA_DUYET);
            saved.setNguoiDuyet("Hệ thống (duyệt tự động theo định mức)");
            saved.setNgayDuyet(LocalDateTime.now());
            saved.setGhiChuDuyet("Trong định mức " + config.dinhMucTuDuyet() + " thiết bị/đơn và đủ tồn kho");
            repo.save(saved);
            thongBao.guiVaiTro("YEU_CAU", ThongBaoService.INFO, "Cần xuất kho cho đơn lắp đặt " + maDon,
                "Yêu cầu " + saved.getMaYeuCau() + " đã được tự động duyệt (" + tong + " thiết bị). "
                    + "Lập phiếu xuất và bấm \"Lấy theo gợi ý FIFO\".", "phieu-xuat", TaiKhoan.WAREHOUSE);
            if (ktv != null) {
                thongBao.guiNguoi(ktv.getTenDangNhap(), "YEU_CAU", ThongBaoService.SUCCESS,
                    "Đơn " + maDon + " đã được cấp thiết bị", "Yêu cầu " + saved.getMaYeuCau()
                        + " tự động duyệt, chờ Thủ kho xuất.", "yeu-cau");
            }
        } else {
            saved.setGhiChuDuyet("Chờ duyệt tay: " + lyDo);
            repo.save(saved);
            thongBao.guiVaiTro("YEU_CAU", ThongBaoService.WARNING, "Đơn lắp đặt " + maDon + " cần duyệt tay",
                "Yêu cầu " + saved.getMaYeuCau() + " không tự duyệt được. Lý do: " + lyDo + ".", "yeu-cau",
                TaiKhoan.MANAGER, TaiKhoan.ADMIN);
        }
        Map<String, Object> m = ketQuaDon(saved);
        m.put("daTonTai", false);
        m.put("lyDoChoDuyet", lyDo);
        return m;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> trangThaiDon(String maDon) {
        YeuCauCapPhat y = repo.findFirstByMaThamChieu(maDon == null ? "" : maDon.trim().toUpperCase(Locale.ROOT))
            .orElseThrow(() -> ApiException.notFound("Không tìm thấy đơn " + maDon));
        return ketQuaDon(y);
    }

    private Map<String, Object> ketQuaDon(YeuCauCapPhat y) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("maDon", y.getMaThamChieu());
        m.put("maYeuCau", y.getMaYeuCau());
        m.put("trangThai", y.getTrangThai());
        m.put("nguoiDuyet", y.getNguoiDuyet());
        m.put("ghiChuDuyet", y.getGhiChuDuyet());
        m.put("ngayDuyet", y.getNgayDuyet());
        if (y.getPhieuXuatId() != null) {
            exports.findById(y.getPhieuXuatId()).ifPresent(p -> m.put("maPhieuXuat", p.getMaPhieu()));
        }
        String msg = switch (y.getTrangThai()) {
            case TrangThai.YC_DA_DUYET -> "Đã duyệt - chờ kho xuất thiết bị";
            case TrangThai.YC_DA_XUAT -> "Kho đã xuất thiết bị cho kỹ thuật viên";
            case TrangThai.YC_TU_CHOI -> "Bị từ chối: " + Texts.orEmpty(y.getGhiChuDuyet());
            case TrangThai.YC_DA_HUY -> "Đã hủy";
            default -> "Chờ Trưởng kho duyệt";
        };
        m.put("message", msg);
        return m;
    }

    /** Goi y serial can xuat cho yeu cau theo FIFO (nhap truoc - xuat truoc). */
    @Transactional(readOnly = true)
    public Map<String, Object> goiYXuat(Long id) {
        YeuCauCapPhat y = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        List<Map<String, Object>> rows = new ArrayList<>();
        List<String> thieu = new ArrayList<>();
        for (ChiTietYeuCau c : items.findByYeuCauIdIn(List.of(y.getId()))) {
            List<ThietBi> list = devices.fifo(c.getModelId(), PageRequest.of(0, c.getSoLuong()));
            for (ThietBi t : list) {
                Map<String, Object> r = new LinkedHashMap<>();
                r.put("id", t.getId());
                r.put("maThietBi", t.getMaThietBi());
                r.put("serialNumber", t.getSerialNumber());
                r.put("tenThietBi", t.getTenThietBi());
                r.put("loaiThietBi", t.getLoaiThietBi());
                r.put("viTriKho", t.getViTriKho());
                r.put("ngayNhap", t.getNgayNhap());
                r.put("hanBaoHanh", t.getHanBaoHanh());
                r.put("modelId", t.getModelId());
                r.put("trangThai", t.getTrangThai());
                rows.add(r);
            }
            if (list.size() < c.getSoLuong()) {
                String ma = models.findById(c.getModelId()).map(ModelThietBi::getMaModel).orElse("?");
                thieu.add(ma + " thiếu " + (c.getSoLuong() - list.size()));
            }
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("thietBi", rows);
        m.put("thieu", thieu);
        return m;
    }
}
