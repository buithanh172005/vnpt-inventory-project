package com.vnpt.inventory.controller;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.model.ModelThietBi;
import com.vnpt.inventory.model.NhaCungCap;
import com.vnpt.inventory.model.PhieuXuat;
import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.repository.*;
import com.vnpt.inventory.security.Roles;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

/** Danh muc: model thiet bi, nha cung cap, don vi / muc dich (goi y nhap lieu). */
@RestController
@RequestMapping("/api")
public class DanhMucController {

    public static final List<String> MUC_DICH = List.of(
        "Lắp đặt dịch vụ cho khách hàng", "Lắp đặt cho khách hàng doanh nghiệp", "Thay thế thiết bị lỗi tại nhà trạm",
        "Mở rộng / nâng cấp hạ tầng mạng", "Dự phòng", "Sử dụng nội bộ");

    private final ModelThietBiRepository models;
    private final NhaCungCapRepository suppliers;
    private final ThietBiRepository devices;
    private final PhieuNhapRepository imports;
    private final ChiTietYeuCauRepository requestItems;
    private final PhieuXuatRepository exports;
    private final TaiKhoanRepository users;

    public DanhMucController(ModelThietBiRepository models, NhaCungCapRepository suppliers, ThietBiRepository devices,
                             PhieuNhapRepository imports, ChiTietYeuCauRepository requestItems,
                             PhieuXuatRepository exports, TaiKhoanRepository users) {
        this.models = models;
        this.suppliers = suppliers;
        this.devices = devices;
        this.imports = imports;
        this.requestItems = requestItems;
        this.exports = exports;
        this.users = users;
    }

    // ---------------------------------------------------------------- Model thiet bi
    @GetMapping("/model-thiet-bi")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> models() {
        Map<Long, Long> ton = new HashMap<>();
        devices.countByModelWithTrangThai("TRONG_KHO").forEach(r -> ton.put((Long) r[0], ((Number) r[1]).longValue()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (ModelThietBi m : models.findAll(Sort.by("loaiThietBi", "tenModel"))) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", m.getId());
            r.put("maModel", m.getMaModel());
            r.put("tenModel", m.getTenModel());
            r.put("loaiThietBi", m.getLoaiThietBi());
            r.put("hangSanXuat", m.getHangSanXuat());
            r.put("soThangBaoHanh", m.getSoThangBaoHanh());
            r.put("tonToiThieu", m.getTonToiThieu());
            r.put("donGia", m.getDonGia());
            r.put("donViTinh", m.getDonViTinh());
            r.put("moTa", m.getMoTa());
            r.put("kichHoat", !Boolean.FALSE.equals(m.getKichHoat()));
            r.put("tonKho", ton.getOrDefault(m.getId(), 0L));
            out.add(r);
        }
        return out;
    }

    private void validate(ModelThietBi m) {
        if (Texts.blank(m.getMaModel()) || Texts.blank(m.getTenModel()) || Texts.blank(m.getLoaiThietBi())) {
            throw ApiException.badRequest("Mã model, tên model và loại thiết bị là bắt buộc");
        }
        if (m.getSoThangBaoHanh() != null && (m.getSoThangBaoHanh() < 0 || m.getSoThangBaoHanh() > 120)) {
            throw ApiException.badRequest("Số tháng bảo hành từ 0 đến 120");
        }
        if (m.getTonToiThieu() != null && m.getTonToiThieu() < 0) {
            throw ApiException.badRequest("Tồn tối thiểu không được âm");
        }
        if (m.getDonGia() != null && m.getDonGia().signum() < 0) {
            throw ApiException.badRequest("Đơn giá không được âm");
        }
    }

    @PostMapping("/model-thiet-bi")
    @PreAuthorize(Roles.QUAN_LY)
    @Transactional
    public ModelThietBi createModel(@RequestBody ModelThietBi m) {
        validate(m);
        m.setId(null);
        m.setMaModel(m.getMaModel().trim().toUpperCase(Locale.ROOT));
        if (models.existsByMaModelIgnoreCase(m.getMaModel())) {
            throw ApiException.conflict("Mã model " + m.getMaModel() + " đã tồn tại");
        }
        m.setTenModel(m.getTenModel().trim());
        m.setLoaiThietBi(m.getLoaiThietBi().trim());
        if (m.getKichHoat() == null) {
            m.setKichHoat(true);
        }
        m.setNgayTao(LocalDateTime.now());
        return models.save(m);
    }

    @PutMapping("/model-thiet-bi/{id}")
    @PreAuthorize(Roles.QUAN_LY)
    @Transactional
    public ModelThietBi updateModel(@PathVariable Long id, @RequestBody ModelThietBi in) {
        ModelThietBi m = models.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy model"));
        validate(in);
        String ma = in.getMaModel().trim().toUpperCase(Locale.ROOT);
        if (!ma.equalsIgnoreCase(m.getMaModel()) && models.existsByMaModelIgnoreCase(ma)) {
            throw ApiException.conflict("Mã model " + ma + " đã tồn tại");
        }
        m.setMaModel(ma);
        m.setTenModel(in.getTenModel().trim());
        m.setLoaiThietBi(in.getLoaiThietBi().trim());
        m.setHangSanXuat(Texts.clean(in.getHangSanXuat()));
        m.setSoThangBaoHanh(in.getSoThangBaoHanh());
        m.setTonToiThieu(in.getTonToiThieu());
        m.setDonGia(in.getDonGia());
        m.setDonViTinh(Texts.clean(in.getDonViTinh()));
        m.setMoTa(Texts.clean(in.getMoTa()));
        m.setKichHoat(in.getKichHoat() == null || in.getKichHoat());
        return models.save(m);
    }

    @DeleteMapping("/model-thiet-bi/{id}")
    @PreAuthorize(Roles.QUAN_LY)
    @Transactional
    public Map<String, Object> deleteModel(@PathVariable Long id) {
        ModelThietBi m = models.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy model"));
        if (devices.existsByModelId(id) || requestItems.existsByModelId(id)) {
            throw ApiException.conflict("Model " + m.getMaModel()
                + " đã có thiết bị hoặc yêu cầu sử dụng. Hãy chuyển sang \"Ngừng sử dụng\" thay vì xóa.");
        }
        models.delete(m);
        return Map.of("message", "Đã xóa model " + m.getMaModel());
    }

    // ---------------------------------------------------------------- Nha cung cap
    @GetMapping("/nha-cung-cap")
    public List<NhaCungCap> suppliers() {
        return suppliers.findAll(Sort.by("tenNcc"));
    }

    private void validate(NhaCungCap n) {
        if (Texts.blank(n.getTenNcc())) {
            throw ApiException.badRequest("Tên nhà cung cấp là bắt buộc");
        }
        if (!Texts.blank(n.getEmail()) && !n.getEmail().trim().matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            throw ApiException.badRequest("Email không đúng định dạng");
        }
        if (!Texts.blank(n.getMaSoThue()) && !n.getMaSoThue().trim().matches("^\\d{10}(-\\d{3})?$")) {
            throw ApiException.badRequest("Mã số thuế gồm 10 số (hoặc 10 số + \"-\" + 3 số với chi nhánh)");
        }
    }

    private void copy(NhaCungCap from, NhaCungCap to) {
        to.setTenNcc(from.getTenNcc().trim());
        to.setMaSoThue(Texts.clean(from.getMaSoThue()));
        to.setNguoiLienHe(Texts.clean(from.getNguoiLienHe()));
        to.setSoDienThoai(Texts.clean(from.getSoDienThoai()));
        to.setDiaChi(Texts.clean(from.getDiaChi()));
        to.setEmail(Texts.clean(from.getEmail()));
    }

    @PostMapping("/nha-cung-cap")
    @PreAuthorize(Roles.QUAN_LY)
    @Transactional
    public NhaCungCap createSupplier(@RequestBody NhaCungCap in) {
        validate(in);
        if (suppliers.existsByTenNccIgnoreCase(in.getTenNcc().trim())) {
            throw ApiException.conflict("Nhà cung cấp \"" + in.getTenNcc().trim() + "\" đã tồn tại");
        }
        NhaCungCap n = new NhaCungCap();
        copy(in, n);
        return suppliers.save(n);
    }

    @PutMapping("/nha-cung-cap/{id}")
    @PreAuthorize(Roles.QUAN_LY)
    @Transactional
    public NhaCungCap updateSupplier(@PathVariable Long id, @RequestBody NhaCungCap in) {
        NhaCungCap n = suppliers.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy nhà cung cấp"));
        validate(in);
        copy(in, n);
        return suppliers.save(n);
    }

    @DeleteMapping("/nha-cung-cap/{id}")
    @PreAuthorize(Roles.QUAN_LY)
    @Transactional
    public Map<String, Object> deleteSupplier(@PathVariable Long id) {
        NhaCungCap n = suppliers.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy nhà cung cấp"));
        if (devices.existsByNhaCungCapId(id) || imports.existsByNhaCungCapId(id)) {
            throw ApiException.conflict("Không thể xóa \"" + n.getTenNcc()
                + "\" vì đã có phiếu nhập / thiết bị liên quan. Dữ liệu lịch sử cần được giữ nguyên.");
        }
        suppliers.delete(n);
        return Map.of("message", "Đã xóa nhà cung cấp " + n.getTenNcc());
    }

    // ---------------------------------------------------------------- Goi y nhap lieu
    @GetMapping("/danh-muc/goi-y")
    @Transactional(readOnly = true)
    public Map<String, Object> suggestions() {
        Set<String> donVi = new TreeSet<>();
        users.findAll().stream().map(TaiKhoan::getBoPhan).filter(Objects::nonNull).forEach(donVi::add);
        Set<String> nguoiNhan = new TreeSet<>();
        for (PhieuXuat p : exports.findAll()) {
            if (p.getBoPhan() != null) {
                donVi.add(p.getBoPhan());
            }
            if (p.getNguoiNhan() != null) {
                nguoiNhan.add(p.getNguoiNhan());
            }
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("donVi", donVi);
        m.put("nguoiNhan", nguoiNhan);
        m.put("mucDich", MUC_DICH);
        m.put("viTri", devices.distinctViTri());
        m.put("loaiThietBi", devices.distinctLoai());
        m.put("lyDoThuHoi", List.of("Khách hàng hủy dịch vụ", "Thay thế thiết bị lỗi", "Hết nhu cầu sử dụng",
            "Nâng cấp thiết bị mới", "Điều chuyển đơn vị"));
        return m;
    }
}
