package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Kiem ke kho bang quet ma: so sach = thiet bi dang nam trong kho (Trong kho + Hong) thuoc pham vi.
 * Quet tung Serial tren ke -> KHOP / THUA. Ket thuc -> phan con lai la THIEU.
 */
@Service
public class KiemKeService {

    private static final Set<String> TRONG_KHO_VAT_LY = Set.of(TrangThai.TRONG_KHO, TrangThai.HONG);

    private final KiemKeRepository repo;
    private final ChiTietKiemKeRepository items;
    private final ThietBiRepository devices;
    private final MaSoService maSo;
    private final KhoService kho;
    private final ThongBaoService thongBao;
    private final DanhMucLookup lookup;

    public KiemKeService(KiemKeRepository repo, ChiTietKiemKeRepository items, ThietBiRepository devices,
                         MaSoService maSo, KhoService kho, ThongBaoService thongBao, DanhMucLookup lookup) {
        this.repo = repo;
        this.items = items;
        this.devices = devices;
        this.maSo = maSo;
        this.kho = kho;
        this.thongBao = thongBao;
        this.lookup = lookup;
    }

    private boolean trongPhamVi(ThietBi t, String phamVi) {
        return TRONG_KHO_VAT_LY.contains(t.getTrangThai())
            && (phamVi == null || phamVi.equals(t.getViTriKho()));
    }

    private List<ThietBi> soSach(String phamVi) {
        return devices.findByTrangThaiIn(TRONG_KHO_VAT_LY).stream()
            .filter(t -> phamVi == null || phamVi.equals(t.getViTriKho()))
            .toList();
    }

    @Transactional
    public KiemKe tao(String phamVi, String ghiChu) {
        String pv = Texts.clean(phamVi);
        KiemKe k = new KiemKe();
        k.setMaPhieu(maSo.chungTu("KK", LocalDate.now(), repo::existsByMaPhieu));
        k.setNgayKiemKe(LocalDate.now());
        k.setPhamVi(pv);
        k.setTrangThai(KiemKe.DANG_KIEM);
        k.setNguoiTao(kho.nguoiThucHien());
        k.setGhiChu(Texts.clean(ghiChu));
        k.setSoLuongSoSach(soSach(pv).size());
        k.setNgayTao(LocalDateTime.now());
        return repo.save(k);
    }

    @Transactional
    public Map<String, Object> quet(Long id, String serialRaw) {
        KiemKe k = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu kiểm kê"));
        if (!KiemKe.DANG_KIEM.equals(k.getTrangThai())) {
            throw ApiException.conflict("Phiếu kiểm kê đã kết thúc");
        }
        String serial = Texts.serial(serialRaw);
        if (Texts.blank(serial)) {
            throw ApiException.badRequest("Serial trống");
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("serialNumber", serial);
        if (items.existsByKiemKeIdAndSerialNumber(id, serial)) {
            res.put("ketQua", "DA_QUET");
            res.put("thongBao", "Serial " + serial + " đã được quét trước đó");
            return res;
        }
        Optional<ThietBi> found = devices.findFirstBySerialNumberIgnoreCase(serial);
        ChiTietKiemKe c = new ChiTietKiemKe();
        c.setKiemKeId(id);
        c.setSerialNumber(serial);
        c.setThoiGianQuet(LocalDateTime.now());
        if (found.isPresent() && trongPhamVi(found.get(), k.getPhamVi())) {
            c.setThietBiId(found.get().getId());
            c.setKetQua(ChiTietKiemKe.KHOP);
            res.put("thongBao", "Khớp sổ sách");
        } else {
            c.setKetQua(ChiTietKiemKe.THUA);
            String ly;
            if (found.isEmpty()) {
                ly = "Không có trong hệ thống";
            } else {
                ThietBi t = found.get();
                c.setThietBiId(t.getId());
                ly = TRONG_KHO_VAT_LY.contains(t.getTrangThai())
                    ? "Sổ sách ghi ở vị trí " + Texts.orEmpty(t.getViTriKho())
                    : "Sổ sách đang ở trạng thái \"" + TrangThai.ten(t.getTrangThai()) + "\""
                        + (t.getNguoiDangGiu() == null ? "" : " - " + t.getNguoiDangGiu());
            }
            c.setGhiChu(ly);
            res.put("thongBao", "Chênh lệch: " + ly);
        }
        items.save(c);
        res.put("ketQua", c.getKetQua());
        found.ifPresent(t -> res.put("thietBi", lookup.thietBi(t, lookup.load())));
        return res;
    }

    @Transactional
    public KiemKe hoanThanh(Long id) {
        KiemKe k = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu kiểm kê"));
        if (!KiemKe.DANG_KIEM.equals(k.getTrangThai())) {
            throw ApiException.conflict("Phiếu kiểm kê đã kết thúc");
        }
        List<ChiTietKiemKe> scanned = items.findByKiemKeIdOrderByThoiGianQuetDesc(id);
        Set<Long> daQuet = new HashSet<>();
        int khop = 0;
        int thua = 0;
        for (ChiTietKiemKe c : scanned) {
            if (ChiTietKiemKe.KHOP.equals(c.getKetQua())) {
                khop++;
                daQuet.add(c.getThietBiId());
            } else if (ChiTietKiemKe.THUA.equals(c.getKetQua())) {
                thua++;
            }
        }
        List<ThietBi> expected = soSach(k.getPhamVi());
        int thieu = 0;
        LocalDateTime now = LocalDateTime.now();
        for (ThietBi t : expected) {
            if (!daQuet.contains(t.getId())) {
                ChiTietKiemKe c = new ChiTietKiemKe();
                c.setKiemKeId(id);
                c.setSerialNumber(t.getSerialNumber());
                c.setThietBiId(t.getId());
                c.setKetQua(ChiTietKiemKe.THIEU);
                c.setGhiChu("Không tìm thấy khi kiểm kê" + (t.getViTriKho() == null ? "" : " - vị trí " + t.getViTriKho()));
                c.setThoiGianQuet(now);
                items.save(c);
                thieu++;
            }
        }
        k.setSoLuongSoSach(expected.size());
        k.setSoLuongKhop(khop);
        k.setSoLuongThua(thua);
        k.setSoLuongThieu(thieu);
        k.setTrangThai(KiemKe.HOAN_THANH);
        k.setNgayHoanThanh(now);
        repo.save(k);
        boolean lech = thieu > 0 || thua > 0;
        thongBao.guiVaiTro("KIEM_KE", lech ? ThongBaoService.WARNING : ThongBaoService.SUCCESS,
            "Kết quả kiểm kê " + k.getMaPhieu(),
            "Sổ sách " + expected.size() + ", khớp " + khop + ", thiếu " + thieu + ", thừa " + thua
                + (lech ? ". Cần xác minh chênh lệch." : ". Kho khớp sổ sách."),
            "kiem-ke", TaiKhoan.MANAGER, TaiKhoan.ADMIN);
        return k;
    }

    @Transactional(readOnly = true)
    public List<KiemKe> danhSach() {
        return repo.findAll(Sort.by(Sort.Direction.DESC, "ngayTao"));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> chiTiet(Long id) {
        KiemKe k = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu kiểm kê"));
        List<ChiTietKiemKe> list = items.findByKiemKeIdOrderByThoiGianQuetDesc(id);
        Map<Long, ThietBi> tb = new HashMap<>();
        devices.findAllById(list.stream().map(ChiTietKiemKe::getThietBiId).filter(Objects::nonNull).toList())
            .forEach(t -> tb.put(t.getId(), t));
        List<Map<String, Object>> rows = new ArrayList<>();
        for (ChiTietKiemKe c : list) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", c.getId());
            r.put("serialNumber", c.getSerialNumber());
            r.put("ketQua", c.getKetQua());
            r.put("ghiChu", c.getGhiChu());
            r.put("thoiGianQuet", c.getThoiGianQuet());
            ThietBi t = c.getThietBiId() == null ? null : tb.get(c.getThietBiId());
            r.put("thietBiId", c.getThietBiId());
            r.put("tenThietBi", t == null ? null : t.getTenThietBi());
            r.put("viTriKho", t == null ? null : t.getViTriKho());
            rows.add(r);
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("phieu", k);
        m.put("chiTiet", rows);
        long khop = list.stream().filter(c -> ChiTietKiemKe.KHOP.equals(c.getKetQua())).count();
        m.put("daQuetKhop", khop);
        m.put("soSachHienTai", KiemKe.DANG_KIEM.equals(k.getTrangThai()) ? soSach(k.getPhamVi()).size() : k.getSoLuongSoSach());
        return m;
    }
}
