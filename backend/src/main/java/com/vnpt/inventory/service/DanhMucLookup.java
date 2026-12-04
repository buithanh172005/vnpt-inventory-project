package com.vnpt.inventory.service;

import com.vnpt.inventory.model.ModelThietBi;
import com.vnpt.inventory.model.NhaCungCap;
import com.vnpt.inventory.model.ThietBi;
import com.vnpt.inventory.model.TrangThai;
import com.vnpt.inventory.repository.ModelThietBiRepository;
import com.vnpt.inventory.repository.NhaCungCapRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Nap danh muc (model, nha cung cap) va chuyen thiet bi thanh du lieu hien thi day du. */
@Service
public class DanhMucLookup {

    private final ModelThietBiRepository models;
    private final NhaCungCapRepository suppliers;

    public DanhMucLookup(ModelThietBiRepository models, NhaCungCapRepository suppliers) {
        this.models = models;
        this.suppliers = suppliers;
    }

    public record Refs(Map<Long, ModelThietBi> models, Map<Long, NhaCungCap> suppliers) {
    }

    public Refs load() {
        return new Refs(
            models.findAll().stream().collect(Collectors.toMap(ModelThietBi::getId, Function.identity())),
            suppliers.findAll().stream().collect(Collectors.toMap(NhaCungCap::getId, Function.identity())));
    }

    public Map<String, Object> thietBi(ThietBi t, Refs refs) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", t.getId());
        m.put("maThietBi", t.getMaThietBi());
        m.put("serialNumber", t.getSerialNumber());
        m.put("tenThietBi", t.getTenThietBi());
        m.put("loaiThietBi", t.getLoaiThietBi());
        m.put("trangThai", t.getTrangThai());
        m.put("tenTrangThai", TrangThai.ten(t.getTrangThai()));
        m.put("viTriKho", t.getViTriKho());
        m.put("hanBaoHanh", t.getHanBaoHanh());
        Long conLai = t.getHanBaoHanh() == null ? null : ChronoUnit.DAYS.between(LocalDate.now(), t.getHanBaoHanh());
        m.put("soNgayConBaoHanh", conLai);
        m.put("nguoiDangGiu", t.getNguoiDangGiu());
        m.put("donViSuDung", t.getDonViSuDung());
        m.put("ngayNhap", t.getNgayNhap());
        m.put("giaNhap", t.getGiaNhap());
        m.put("ghiChu", t.getGhiChu());
        m.put("ngayTao", t.getNgayTao());
        m.put("modelId", t.getModelId());
        ModelThietBi model = t.getModelId() == null ? null : refs.models().get(t.getModelId());
        m.put("maModel", model == null ? null : model.getMaModel());
        m.put("tenModel", model == null ? null : model.getTenModel());
        m.put("hangSanXuat", model == null ? null : model.getHangSanXuat());
        m.put("nhaCungCapId", t.getNhaCungCapId());
        NhaCungCap ncc = t.getNhaCungCapId() == null ? null : refs.suppliers().get(t.getNhaCungCapId());
        m.put("tenNhaCungCap", ncc == null ? null : ncc.getTenNcc());
        return m;
    }
}
