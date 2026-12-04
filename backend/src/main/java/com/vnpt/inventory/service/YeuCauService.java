package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.ErrorItem;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.DongYeuCau;
import com.vnpt.inventory.dto.Requests.YeuCauRequest;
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

    public YeuCauService(YeuCauCapPhatRepository repo, ChiTietYeuCauRepository items, ModelThietBiRepository models,
                         ThietBiRepository devices, PhieuXuatRepository exports, MaSoService maSo,
                         ThongBaoService thongBao) {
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
}
