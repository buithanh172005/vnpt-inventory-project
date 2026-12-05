package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.ErrorItem;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.AsnRequest;
import com.vnpt.inventory.dto.Requests.AsnThung;
import com.vnpt.inventory.dto.Requests.DongNhap;
import com.vnpt.inventory.dto.Requests.NccInfo;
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
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * NHAN HANG TU DONG - quy trinh chuan cua kho:
 *
 *  1. He thong nguon (nha may / NCC) gui THONG BAO GIAO HANG (ASN): lo -> thung -> danh sach serial.
 *     Kho tu tao "lo hang cho nhan", tu kiem tra truoc: serial trung, model chua khai bao -> NGOAI LE.
 *  2. Hang den: quet MA THUNG (hoac ma lo, hoac cong kho tu dong) -> nhan ca thung, tu chon ke (xep kho).
 *  3. Du thung (hoac Thu kho "chot lo") -> TU DONG lap phieu nhap, ghi nhat ky, in tem.
 *     Thung khong den -> ngoai le THIEU; thung den muon sau do -> tu lap phieu nhap bo sung.
 *  4. Nhan vien chi xu ly NGOAI LE (truong hop bat dac di).
 */
@Service
public class NhanHangService {

    private static final DateTimeFormatter DMY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final LoHangRepository los;
    private final ThungHangRepository thungs;
    private final ChiTietLoHangRepository lines;
    private final NgoaiLeRepository ngoaiLe;
    private final ModelThietBiRepository models;
    private final NhaCungCapRepository suppliers;
    private final ThietBiRepository devices;
    private final PhieuNhapService phieuNhap;
    private final PhieuNhapRepository receipts;
    private final XepKhoService xepKho;
    private final TuDongHoaConfig config;
    private final ThongBaoService thongBao;
    private final KhoService kho;

    public NhanHangService(LoHangRepository los, ThungHangRepository thungs, ChiTietLoHangRepository lines,
                           NgoaiLeRepository ngoaiLe, ModelThietBiRepository models, NhaCungCapRepository suppliers,
                           ThietBiRepository devices, PhieuNhapService phieuNhap, PhieuNhapRepository receipts,
                           XepKhoService xepKho, TuDongHoaConfig config, ThongBaoService thongBao, KhoService kho) {
        this.los = los;
        this.thungs = thungs;
        this.lines = lines;
        this.ngoaiLe = ngoaiLe;
        this.models = models;
        this.suppliers = suppliers;
        this.devices = devices;
        this.phieuNhap = phieuNhap;
        this.receipts = receipts;
        this.xepKho = xepKho;
        this.config = config;
        this.thongBao = thongBao;
        this.kho = kho;
    }

    private static String ma(String s) {
        return s == null ? "" : s.trim().toUpperCase(Locale.ROOT);
    }

    // ===================================================================== 1. Nhan thong bao giao hang
    @Transactional
    public Map<String, Object> nhanAsn(AsnRequest req) {
        List<ErrorItem> errors = new ArrayList<>();
        String maLo = ma(req.maLo());
        if (maLo.isEmpty()) {
            errors.add(ErrorItem.of("Thiếu mã lô hàng (maLo)"));
        }
        List<AsnThung> thungIn = req.thung() == null ? List.of() : req.thung();
        if (thungIn.isEmpty()) {
            errors.add(ErrorItem.of("Lô hàng phải có ít nhất một thùng"));
        }
        Set<String> maThungs = new HashSet<>();
        for (int i = 0; i < thungIn.size(); i++) {
            AsnThung t = thungIn.get(i);
            String mt = t == null ? "" : ma(t.maThung());
            if (mt.isEmpty()) {
                errors.add(ErrorItem.row(i + 1, "maThung", "Thiếu mã thùng"));
            } else if (!maThungs.add(mt)) {
                errors.add(ErrorItem.row(i + 1, "maThung", "Mã thùng " + mt + " bị lặp trong lô"));
            }
            if (t != null && (t.serials() == null || t.serials().isEmpty())) {
                errors.add(ErrorItem.row(i + 1, "serials", "Thùng " + mt + " không có serial nào"));
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Thông báo giao hàng không hợp lệ", errors);
        }
        Optional<LoHang> existed = los.findFirstByMaLo(maLo);
        if (existed.isPresent()) {
            Map<String, Object> m = tomTat(existed.get());
            m.put("daTonTai", true);
            m.put("message", "Lô " + maLo + " đã được ghi nhận trước đó");
            return m;
        }
        for (String mt : maThungs) {
            if (thungs.findFirstByMaThungIgnoreCase(mt).isPresent()) {
                throw ApiException.conflict("Mã thùng " + mt + " đã thuộc một lô hàng khác");
            }
        }

        NhaCungCap ncc = timNcc(req.nhaCungCap(), req.heThongNguon());
        LoHang lo = new LoHang();
        lo.setMaLo(maLo);
        lo.setHeThongNguon(Texts.blank(req.heThongNguon()) ? "Hệ thống bên ngoài" : req.heThongNguon().trim());
        lo.setNguon(lo.getHeThongNguon().toUpperCase(Locale.ROOT).contains("FACTORY")
            || Texts.fold(lo.getHeThongNguon()).contains("nha may") ? "NHA_MAY" : "NHA_CUNG_CAP");
        lo.setSoDonHang(Texts.clean(req.soDonHang()));
        lo.setNhaCungCapId(ncc.getId());
        lo.setNgayDuKien(req.ngayDuKien());
        lo.setGhiChu(Texts.clean(req.ghiChu()));
        lo.setTrangThai(LoHang.CHO_NHAN);
        lo.setSoDaNhan(0);
        lo.setNgayTao(LocalDateTime.now());
        lo = los.save(lo);

        // Kiem tra serial mot lan cho ca lo: trung trong lo, da co trong kho, dang nam o lo khac chua nhap
        List<String> all = new ArrayList<>();
        thungIn.forEach(t -> t.serials().forEach(s -> all.add(Texts.serial(s))));
        Set<String> trongKho = new HashSet<>();
        Set<String> loKhac = new HashSet<>();
        for (int i = 0; i < all.size(); i += 500) {
            List<String> part = all.subList(i, Math.min(all.size(), i + 500));
            devices.findBySerialUpperIn(part).forEach(t -> trongKho.add(Texts.serial(t.getSerialNumber())));
            loKhac.addAll(lines.findDangCho(part));
        }
        Map<String, ModelThietBi> modelByCode = new HashMap<>();
        models.findAll().forEach(m -> modelByCode.put(ma(m.getMaModel()), m));

        Set<String> seen = new HashSet<>();
        int tong = 0;
        int loi = 0;
        for (AsnThung t : thungIn) {
            ModelThietBi model = modelByCode.get(ma(t.maModel()));
            ThungHang th = new ThungHang();
            th.setLoHangId(lo.getId());
            th.setMaThung(ma(t.maThung()));
            th.setMaModel(ma(t.maModel()));
            th.setModelId(model == null ? null : model.getId());
            th.setSoLuong(t.serials().size());
            th.setTrangThai(ThungHang.CHO_NHAN);
            th = thungs.save(th);
            if (model == null) {
                taoNgoaiLe(lo, th, null, NgoaiLe.MODEL_LA, t.serials().size(),
                    "Model \"" + Texts.orEmpty(t.maModel()) + "\" chưa khai báo trong danh mục - " + t.serials().size()
                        + " thiết bị của thùng " + th.getMaThung() + " chưa thể nhập");
            }
            for (String raw : t.serials()) {
                String s = Texts.serial(raw);
                ChiTietLoHang ln = new ChiTietLoHang();
                ln.setLoHangId(lo.getId());
                ln.setThungId(th.getId());
                ln.setSerialNumber(s);
                ln.setModelId(th.getModelId());
                ln.setMaModel(th.getMaModel());
                ln.setDonGia(t.donGia() != null ? t.donGia() : (model == null ? null : model.getDonGia()));
                ln.setNgaySanXuat(t.ngaySanXuat());
                String lyDo = null;
                if (Texts.blank(s)) {
                    lyDo = "Serial trống";
                } else if (!seen.add(s)) {
                    lyDo = "Serial " + s + " bị lặp trong cùng lô";
                } else if (trongKho.contains(s)) {
                    lyDo = "Serial " + s + " đã tồn tại trong kho";
                } else if (loKhac.contains(s)) {
                    lyDo = "Serial " + s + " đang nằm trong một lô hàng khác chưa nhập xong";
                }
                if (model == null) {
                    ln.setTrangThai(ChiTietLoHang.LOI);
                } else if (lyDo != null) {
                    ln.setTrangThai(ChiTietLoHang.LOI);
                    taoNgoaiLe(lo, th, s, NgoaiLe.TRUNG_SERIAL, 1, lyDo + " (thùng " + th.getMaThung() + ")");
                    loi++;
                } else {
                    ln.setTrangThai(ChiTietLoHang.CHO);
                }
                lines.save(ln);
                tong++;
            }
            if (model == null) {
                loi++;
            }
        }
        lo.setTongThung(thungIn.size());
        lo.setTongSerial(tong);
        los.save(lo);

        thongBao.guiVaiTro("LO_HANG", ThongBaoService.INFO, "Lô hàng " + maLo + " sắp về kho",
            thungIn.size() + " thùng / " + tong + " thiết bị từ " + lo.getHeThongNguon()
                + (lo.getNgayDuKien() == null ? "" : ", dự kiến " + lo.getNgayDuKien().format(DMY))
                + ". Quét mã thùng khi hàng đến, hệ thống tự nhập kho.", "nhan-hang",
            TaiKhoan.WAREHOUSE, TaiKhoan.MANAGER);
        if (loi > 0) {
            thongBao.guiVaiTro("NGOAI_LE", ThongBaoService.WARNING, "Lô " + maLo + " có " + loi + " ngoại lệ cần xử lý",
                "Hệ thống phát hiện serial trùng / model chưa khai báo ngay khi nhận thông báo giao hàng.", "nhan-hang",
                TaiKhoan.WAREHOUSE, TaiKhoan.MANAGER);
        }
        Map<String, Object> m = tomTat(lo);
        m.put("daTonTai", false);
        m.put("soNgoaiLe", loi);
        m.put("message", "Đã ghi nhận lô " + maLo + ": " + thungIn.size() + " thùng, " + tong + " thiết bị"
            + (loi > 0 ? ", " + loi + " ngoại lệ" : ""));
        return m;
    }

    private NhaCungCap timNcc(NccInfo info, String heThong) {
        if (info != null && !Texts.blank(info.maSoThue())) {
            Optional<NhaCungCap> f = suppliers.findFirstByMaSoThue(info.maSoThue().trim());
            if (f.isPresent()) {
                return f.get();
            }
        }
        String ten = info != null && !Texts.blank(info.ten()) ? info.ten().trim()
            : (Texts.blank(heThong) ? "Nhà cung cấp chưa xác định" : heThong.trim());
        return suppliers.findFirstByTenNccIgnoreCase(ten).orElseGet(() -> {
            NhaCungCap n = new NhaCungCap();
            n.setTenNcc(ten);
            if (info != null) {
                n.setMaSoThue(Texts.clean(info.maSoThue()));
                n.setDiaChi(Texts.clean(info.diaChi()));
                n.setSoDienThoai(Texts.clean(info.soDienThoai()));
                n.setEmail(Texts.clean(info.email()));
            }
            return suppliers.save(n);
        });
    }

    private NgoaiLe taoNgoaiLe(LoHang lo, ThungHang th, String serial, String loai, int soLuong, String moTa) {
        NgoaiLe e = new NgoaiLe();
        e.setLoHangId(lo.getId());
        e.setThungId(th == null ? null : th.getId());
        e.setSerialNumber(serial);
        e.setLoai(loai);
        e.setSoLuong(soLuong);
        e.setMoTa(moTa);
        e.setTrangThai(NgoaiLe.MO);
        e.setNgayTao(LocalDateTime.now());
        return ngoaiLe.save(e);
    }

    // ===================================================================== 2. Quet ma khi hang den
    /**
     * Quet ma thung / ma lo / serial bat ky trong thung. cachNhan: QUET_TAY (thu kho) hoac CONG_TU_DONG (cong kho).
     */
    @Transactional
    public Map<String, Object> quet(String raw, String cachNhan) {
        String code = Texts.serial(raw);
        if (Texts.blank(code)) {
            throw ApiException.badRequest("Mã quét trống");
        }
        String nguoi = kho.nguoiThucHien();
        XepKhoService.PhienXep phien = xepKho.moPhien();
        Optional<LoHang> loOpt = los.findFirstByMaLo(code);
        List<ThungHang> vuaNhan = new ArrayList<>();
        LoHang lo;
        String ketQua;
        if (loOpt.isPresent()) {
            lo = loOpt.get();
            kiemTraConNhan(lo);
            for (ThungHang th : thungs.findByLoHangIdOrderByIdAsc(lo.getId())) {
                if (nhanThung(th, lo, phien, nguoi, cachNhan)) {
                    vuaNhan.add(th);
                }
            }
            ketQua = "NHAN_LO";
        } else {
            Optional<ThungHang> thOpt = thungs.findFirstByMaThungIgnoreCase(code);
            if (thOpt.isEmpty()) {
                thOpt = lines.findFirstBySerialNumberAndTrangThaiIn(code, List.of(ChiTietLoHang.CHO))
                    .flatMap(l -> thungs.findById(l.getThungId()));
            }
            ThungHang th = thOpt.orElseThrow(() -> ApiException.notFound(
                "Mã " + code + " không thuộc lô hàng nào đang chờ nhận. Kiểm tra lại tem thùng hoặc liên hệ nhà cung cấp."));
            lo = los.findById(th.getLoHangId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy lô hàng"));
            kiemTraConNhan(lo);
            if (nhanThung(th, lo, phien, nguoi, cachNhan)) {
                vuaNhan.add(th);
            }
            ketQua = "NHAN_THUNG";
        }

        Map<String, Object> res = new LinkedHashMap<>();
        if (vuaNhan.isEmpty()) {
            res.put("ketQua", "DA_NHAN_TRUOC");
            res.put("message", ketQua.equals("NHAN_LO") ? "Lô " + lo.getMaLo() + " đã nhận đủ các thùng trước đó"
                : "Thùng " + code + " đã được nhận trước đó");
        } else {
            int sl = vuaNhan.stream().mapToInt(t -> t.getSoLuong() == null ? 0 : t.getSoLuong()).sum();
            res.put("ketQua", ketQua);
            res.put("message", (ketQua.equals("NHAN_LO") ? "Đã nhận " + vuaNhan.size() + " thùng của lô " + lo.getMaLo()
                : "Đã nhận thùng " + vuaNhan.get(0).getMaThung()) + " (" + sl + " thiết bị) → xếp vào "
                + String.join(", ", vuaNhan.stream().map(ThungHang::getViTriXep).distinct().toList()));
        }

        // Thung den muon sau khi lo da nhap -> lap phieu nhap bo sung ngay
        if (lo.getPhieuNhapId() != null) {
            for (ThungHang th : vuaNhan) {
                String pn = nhapBoSung(lo, th);
                if (pn != null) {
                    res.put("message", res.get("message") + ". Đã lập phiếu nhập bổ sung " + pn);
                }
            }
        } else {
            boolean du = thungs.findByLoHangIdOrderByIdAsc(lo.getId()).stream()
                .noneMatch(t -> ThungHang.CHO_NHAN.equals(t.getTrangThai()));
            if (du && config.nhapTuDong()) {
                String pn = hoanTat(lo);
                res.put("message", res.get("message") + (pn == null ? "" : ". Đã đủ thùng - tự động lập phiếu nhập " + pn));
                res.put("phieuNhap", pn);
            } else if (du) {
                res.put("message", res.get("message") + ". Đã đủ thùng - chờ Thủ kho xác nhận nhập kho");
            }
        }
        res.put("lo", tomTat(lo));
        return res;
    }

    private void kiemTraConNhan(LoHang lo) {
        if (LoHang.DA_HUY.equals(lo.getTrangThai())) {
            throw ApiException.conflict("Lô " + lo.getMaLo() + " đã bị hủy, không nhận hàng");
        }
    }

    private boolean nhanThung(ThungHang th, LoHang lo, XepKhoService.PhienXep phien, String nguoi, String cachNhan) {
        if (ThungHang.DA_NHAN.equals(th.getTrangThai())) {
            return false;
        }
        List<ChiTietLoHang> ls = lines.findByThungId(th.getId());
        long cho = ls.stream().filter(l -> ChiTietLoHang.CHO.equals(l.getTrangThai())).count();
        String loai = th.getModelId() == null ? null
            : models.findById(th.getModelId()).map(ModelThietBi::getLoaiThietBi).orElse(null);
        th.setViTriXep(phien.chonKe(loai, (int) Math.max(cho, 1)));
        th.setTrangThai(ThungHang.DA_NHAN);
        th.setNgayNhan(LocalDateTime.now());
        th.setNguoiNhan(nguoi);
        th.setCachNhan(Texts.blank(cachNhan) ? "QUET_TAY" : cachNhan);
        thungs.save(th);
        for (ChiTietLoHang l : ls) {
            if (ChiTietLoHang.CHO.equals(l.getTrangThai())) {
                l.setTrangThai(ChiTietLoHang.DA_NHAN);
                lines.save(l);
            }
        }
        if (lo.getNgayDen() == null) {
            lo.setNgayDen(LocalDateTime.now());
        }
        if (LoHang.CHO_NHAN.equals(lo.getTrangThai())) {
            lo.setTrangThai(LoHang.DANG_NHAN);
        }
        lo.setSoDaNhan((lo.getSoDaNhan() == null ? 0 : lo.getSoDaNhan()) + (int) cho);
        los.save(lo);
        return true;
    }

    // ===================================================================== 3. Tu dong lap phieu nhap
    /** Thu kho chot lo khi khong cho them thung (thung chua den -> ngoai le THIEU) hoac xac nhan nhap khi tat che do tu dong. */
    @Transactional
    public Map<String, Object> chot(Long id) {
        LoHang lo = los.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy lô hàng"));
        kiemTraConNhan(lo);
        if (lo.getPhieuNhapId() != null) {
            throw ApiException.conflict("Lô " + lo.getMaLo() + " đã nhập kho");
        }
        int thieu = 0;
        for (ThungHang th : thungs.findByLoHangIdOrderByIdAsc(lo.getId())) {
            if (ThungHang.CHO_NHAN.equals(th.getTrangThai())) {
                th.setTrangThai(ThungHang.THIEU);
                thungs.save(th);
                taoNgoaiLe(lo, th, null, NgoaiLe.THIEU, th.getSoLuong() == null ? 0 : th.getSoLuong(),
                    "Thùng " + th.getMaThung() + " (" + th.getSoLuong() + " thiết bị " + Texts.orEmpty(th.getMaModel())
                        + ") không đến khi chốt lô");
                thieu++;
            }
        }
        String pn = hoanTat(lo);
        if (thieu > 0) {
            thongBao.guiVaiTro("NGOAI_LE", ThongBaoService.WARNING, "Lô " + lo.getMaLo() + " thiếu " + thieu + " thùng",
                "Đã nhập phần hàng đến đủ. Thùng thiếu được ghi ngoại lệ; nếu thùng đến sau, quét mã để nhập bổ sung.",
                "nhan-hang", TaiKhoan.MANAGER, TaiKhoan.WAREHOUSE);
        }
        Map<String, Object> m = tomTat(lo);
        m.put("message", "Đã chốt lô " + lo.getMaLo() + (pn == null ? "" : " - phiếu nhập " + pn)
            + (thieu > 0 ? ", " + thieu + " thùng thiếu" : ""));
        return m;
    }

    private String hoanTat(LoHang lo) {
        List<ChiTietLoHang> ok = lines.findByLoHangId(lo.getId()).stream()
            .filter(l -> ChiTietLoHang.DA_NHAN.equals(l.getTrangThai())).toList();
        String pn = null;
        if (!ok.isEmpty()) {
            pn = lapPhieu(lo, ok, "Tự động nhập kho từ lô " + lo.getMaLo() + " (" + lo.getHeThongNguon() + ")");
        } else {
            lo.setPhieuNhapId(-1L);
        }
        lo.setNgayHoanTat(LocalDateTime.now());
        capNhatTrangThai(lo);
        if (pn != null) {
            thongBao.guiVaiTro("LO_HANG", ThongBaoService.SUCCESS, "Đã tự động nhập kho lô " + lo.getMaLo(),
                "Phiếu " + pn + ": " + ok.size() + " thiết bị, đã xếp kệ và ghi nhật ký. Không cần nhập tay.",
                "nhan-hang", TaiKhoan.WAREHOUSE, TaiKhoan.MANAGER);
        }
        return pn;
    }

    /** Lap phieu nhap cho cac dong da nhan (dung lai toan bo kiem tra cua nghiep vu nhap kho). */
    private String lapPhieu(LoHang lo, List<ChiTietLoHang> ok, String ghiChu) {
        Map<Long, String> viTri = new HashMap<>();
        thungs.findByLoHangIdOrderByIdAsc(lo.getId()).forEach(t -> viTri.put(t.getId(), t.getViTriXep()));
        List<DongNhap> rows = new ArrayList<>();
        for (ChiTietLoHang l : ok) {
            rows.add(new DongNhap(l.getModelId(), l.getSerialNumber(), null, null, viTri.get(l.getThungId()),
                l.getDonGia(), null, l.getNgaySanXuat() == null ? null : "NSX " + l.getNgaySanXuat().format(DMY)));
        }
        PhieuNhap p = phieuNhap.taoPhieu(new PhieuNhapRequest(LocalDate.now(), lo.getNhaCungCapId(), lo.getSoDonHang(),
            lo.getHeThongNguon(), null, ghiChu, rows));
        Map<String, Long> idBySerial = new HashMap<>();
        List<String> serials = ok.stream().map(ChiTietLoHang::getSerialNumber).toList();
        for (int i = 0; i < serials.size(); i += 500) {
            devices.findBySerialUpperIn(serials.subList(i, Math.min(serials.size(), i + 500)))
                .forEach(t -> idBySerial.put(Texts.serial(t.getSerialNumber()), t.getId()));
        }
        for (ChiTietLoHang l : ok) {
            l.setTrangThai(ChiTietLoHang.DA_NHAP);
            l.setThietBiId(idBySerial.get(l.getSerialNumber()));
            lines.save(l);
        }
        lo.setPhieuNhapId(p.getId());
        return p.getMaPhieu();
    }

    private String nhapBoSung(LoHang lo, ThungHang th) {
        List<ChiTietLoHang> ok = lines.findByThungId(th.getId()).stream()
            .filter(l -> ChiTietLoHang.DA_NHAN.equals(l.getTrangThai())).toList();
        Long phieuCu = lo.getPhieuNhapId();
        String pn = null;
        if (!ok.isEmpty()) {
            pn = lapPhieu(lo, ok, "Nhập bổ sung thùng " + th.getMaThung() + " của lô " + lo.getMaLo());
        }
        if (phieuCu != null && phieuCu > 0) {
            lo.setPhieuNhapId(phieuCu);
        }
        for (NgoaiLe e : ngoaiLe.findByThungIdAndLoaiAndTrangThai(th.getId(), NgoaiLe.THIEU, NgoaiLe.MO)) {
            dongNgoaiLe(e, "DA_TIM_THAY", "Thùng đến muộn, đã nhập bổ sung" + (pn == null ? "" : " - phiếu " + pn));
        }
        capNhatTrangThai(lo);
        return pn;
    }

    private void capNhatTrangThai(LoHang lo) {
        if (lo.getPhieuNhapId() != null) {
            lo.setTrangThai(ngoaiLe.countByLoHangIdAndTrangThai(lo.getId(), NgoaiLe.MO) > 0
                ? LoHang.CO_NGOAI_LE : LoHang.DA_NHAP);
        }
        los.save(lo);
    }

    // ===================================================================== 4. Xu ly ngoai le
    @Transactional
    public Map<String, Object> xuLy(Long id, String huong, Long modelId, String ghiChu) {
        NgoaiLe e = ngoaiLe.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy ngoại lệ"));
        if (NgoaiLe.DA_XU_LY.equals(e.getTrangThai())) {
            throw ApiException.conflict("Ngoại lệ này đã được xử lý");
        }
        String h = huong == null ? "" : huong.trim().toUpperCase(Locale.ROOT);
        LoHang lo = e.getLoHangId() == null ? null : los.findById(e.getLoHangId()).orElse(null);
        String ketQua = "";
        switch (e.getLoai()) {
            case NgoaiLe.MODEL_LA -> {
                if ("NHAP_THEO_MODEL".equals(h)) {
                    ModelThietBi m = modelId == null ? null : models.findById(modelId).orElse(null);
                    if (m == null) {
                        throw ApiException.badRequest("Chọn model đúng cho thiết bị trong thùng");
                    }
                    ThungHang th = thungs.findById(e.getThungId()).orElseThrow(() -> ApiException.notFound("Không tìm thấy thùng"));
                    th.setModelId(m.getId());
                    th.setMaModel(m.getMaModel());
                    thungs.save(th);
                    String moi = ThungHang.DA_NHAN.equals(th.getTrangThai()) ? ChiTietLoHang.DA_NHAN : ChiTietLoHang.CHO;
                    for (ChiTietLoHang l : lines.findByThungId(th.getId())) {
                        if (ChiTietLoHang.LOI.equals(l.getTrangThai())) {
                            l.setModelId(m.getId());
                            l.setMaModel(m.getMaModel());
                            l.setTrangThai(moi);
                            lines.save(l);
                        }
                    }
                    if (lo != null && lo.getPhieuNhapId() != null && ThungHang.DA_NHAN.equals(th.getTrangThai())) {
                        dongNgoaiLe(e, h, Texts.orEmpty(ghiChu));
                        String pn = nhapBoSung(lo, th);
                        ketQua = pn == null ? "" : " - đã nhập bổ sung phiếu " + pn;
                    }
                } else if (!"TRA_NHA_CUNG_CAP".equals(h)) {
                    throw ApiException.badRequest("Hướng xử lý không hợp lệ");
                }
            }
            case NgoaiLe.TRUNG_SERIAL -> {
                if (!"LOAI_BO".equals(h) && !"TRA_NHA_CUNG_CAP".equals(h)) {
                    throw ApiException.badRequest("Hướng xử lý không hợp lệ");
                }
            }
            case NgoaiLe.THIEU -> {
                if (!"XAC_NHAN_THIEU".equals(h)) {
                    throw ApiException.badRequest("Hướng xử lý không hợp lệ");
                }
                for (ChiTietLoHang l : lines.findByThungId(e.getThungId())) {
                    if (ChiTietLoHang.CHO.equals(l.getTrangThai())) {
                        l.setTrangThai(ChiTietLoHang.LOI);
                        lines.save(l);
                    }
                }
            }
            default -> throw ApiException.badRequest("Loại ngoại lệ không hỗ trợ");
        }
        if (NgoaiLe.MO.equals(e.getTrangThai())) {
            dongNgoaiLe(e, h, Texts.orEmpty(ghiChu));
        }
        if (lo != null) {
            capNhatTrangThai(lo);
        }
        return Map.of("message", "Đã xử lý ngoại lệ" + ketQua);
    }

    private void dongNgoaiLe(NgoaiLe e, String huong, String ghiChu) {
        e.setTrangThai(NgoaiLe.DA_XU_LY);
        e.setHuongXuLy(huong);
        e.setGhiChuXuLy(Texts.clean(ghiChu));
        e.setNguoiXuLy(kho.nguoiThucHien());
        e.setNgayXuLy(LocalDateTime.now());
        ngoaiLe.save(e);
    }

    @Transactional
    public Map<String, Object> huy(Long id, String lyDo) {
        LoHang lo = los.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy lô hàng"));
        if (thungs.findByLoHangIdOrderByIdAsc(id).stream().anyMatch(t -> ThungHang.DA_NHAN.equals(t.getTrangThai()))) {
            throw ApiException.conflict("Lô đã có thùng được nhận, không thể hủy. Hãy chốt lô và xử lý ngoại lệ.");
        }
        lo.setTrangThai(LoHang.DA_HUY);
        lo.setGhiChu((lo.getGhiChu() == null ? "" : lo.getGhiChu() + " | ") + "Hủy: " + Texts.orEmpty(lyDo));
        los.save(lo);
        for (ChiTietLoHang l : lines.findByLoHangId(id)) {
            l.setTrangThai(ChiTietLoHang.LOI);
            lines.save(l);
        }
        for (NgoaiLe e : ngoaiLe.findByLoHangIdOrderByIdAsc(id)) {
            if (NgoaiLe.MO.equals(e.getTrangThai())) {
                dongNgoaiLe(e, "HUY_LO", lyDo);
            }
        }
        return Map.of("message", "Đã hủy lô " + lo.getMaLo());
    }

    // ===================================================================== Truy van
    public Map<String, Object> tomTat(LoHang lo) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", lo.getId());
        m.put("maLo", lo.getMaLo());
        m.put("heThongNguon", lo.getHeThongNguon());
        m.put("nguon", lo.getNguon());
        m.put("soDonHang", lo.getSoDonHang());
        m.put("nhaCungCapId", lo.getNhaCungCapId());
        suppliers.findById(lo.getNhaCungCapId() == null ? -1L : lo.getNhaCungCapId())
            .ifPresent(n -> m.put("tenNhaCungCap", n.getTenNcc()));
        m.put("ngayDuKien", lo.getNgayDuKien());
        m.put("trangThai", lo.getTrangThai());
        m.put("tongThung", lo.getTongThung());
        m.put("tongSerial", lo.getTongSerial());
        m.put("soDaNhan", lo.getSoDaNhan());
        List<ThungHang> ts = thungs.findByLoHangIdOrderByIdAsc(lo.getId());
        m.put("thungDaNhan", ts.stream().filter(t -> ThungHang.DA_NHAN.equals(t.getTrangThai())).count());
        m.put("ngoaiLeMo", ngoaiLe.countByLoHangIdAndTrangThai(lo.getId(), NgoaiLe.MO));
        Long pid = lo.getPhieuNhapId();
        if (pid != null && pid > 0) {
            receipts.findById(pid).ifPresent(p -> {
                m.put("phieuNhapId", p.getId());
                m.put("maPhieuNhap", p.getMaPhieu());
            });
        }
        m.put("ghiChu", lo.getGhiChu());
        m.put("ngayTao", lo.getNgayTao());
        m.put("ngayDen", lo.getNgayDen());
        m.put("ngayHoanTat", lo.getNgayHoanTat());
        return m;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach() {
        return los.findAll(Sort.by(Sort.Direction.DESC, "ngayTao")).stream().map(this::tomTat).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> chiTiet(Long id) {
        LoHang lo = los.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy lô hàng"));
        return chiTietMap(lo);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> chiTietTheoMa(String maLo) {
        LoHang lo = los.findFirstByMaLo(ma(maLo)).orElseThrow(() -> ApiException.notFound("Không tìm thấy lô " + maLo));
        return chiTietMap(lo);
    }

    private Map<String, Object> chiTietMap(LoHang lo) {
        Map<String, Object> m = tomTat(lo);
        List<ChiTietLoHang> ls = lines.findByLoHangId(lo.getId());
        Map<Long, List<ChiTietLoHang>> byThung = new HashMap<>();
        ls.forEach(l -> byThung.computeIfAbsent(l.getThungId(), k -> new ArrayList<>()).add(l));
        List<Map<String, Object>> tl = new ArrayList<>();
        for (ThungHang t : thungs.findByLoHangIdOrderByIdAsc(lo.getId())) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", t.getId());
            r.put("maThung", t.getMaThung());
            r.put("maModel", t.getMaModel());
            r.put("modelId", t.getModelId());
            r.put("soLuong", t.getSoLuong());
            r.put("trangThai", t.getTrangThai());
            r.put("viTriXep", t.getViTriXep());
            r.put("ngayNhan", t.getNgayNhan());
            r.put("nguoiNhan", t.getNguoiNhan());
            r.put("cachNhan", t.getCachNhan());
            List<ChiTietLoHang> sl = byThung.getOrDefault(t.getId(), List.of());
            r.put("serials", sl.stream().map(l -> Map.of("serial", l.getSerialNumber(), "trangThai", l.getTrangThai())).toList());
            tl.add(r);
        }
        m.put("thung", tl);
        m.put("ngoaiLe", ngoaiLe.findByLoHangIdOrderByIdAsc(lo.getId()));
        return m;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSachNgoaiLe(String trangThai) {
        List<NgoaiLe> list = Texts.blank(trangThai) ? ngoaiLe.findAll(Sort.by(Sort.Direction.DESC, "ngayTao"))
            : ngoaiLe.findByTrangThaiOrderByNgayTaoDesc(trangThai);
        Map<Long, String> maLo = new HashMap<>();
        los.findAll().forEach(l -> maLo.put(l.getId(), l.getMaLo()));
        Map<Long, ThungHang> th = new HashMap<>();
        thungs.findAllById(list.stream().map(NgoaiLe::getThungId).filter(Objects::nonNull).toList()).forEach(t -> th.put(t.getId(), t));
        List<Map<String, Object>> out = new ArrayList<>();
        for (NgoaiLe e : list) {
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("id", e.getId());
            r.put("loai", e.getLoai());
            r.put("trangThai", e.getTrangThai());
            r.put("moTa", e.getMoTa());
            r.put("soLuong", e.getSoLuong());
            r.put("serialNumber", e.getSerialNumber());
            r.put("loHangId", e.getLoHangId());
            r.put("maLo", maLo.get(e.getLoHangId()));
            ThungHang t = e.getThungId() == null ? null : th.get(e.getThungId());
            r.put("maThung", t == null ? null : t.getMaThung());
            r.put("maModel", t == null ? null : t.getMaModel());
            r.put("huongXuLy", e.getHuongXuLy());
            r.put("ghiChuXuLy", e.getGhiChuXuLy());
            r.put("nguoiXuLy", e.getNguoiXuLy());
            r.put("ngayXuLy", e.getNgayXuLy());
            r.put("ngayTao", e.getNgayTao());
            out.add(r);
        }
        return out;
    }

    public long demChoNhan() {
        return los.countByTrangThaiIn(List.of(LoHang.CHO_NHAN, LoHang.DANG_NHAN));
    }

    public long demNgoaiLeMo() {
        return ngoaiLe.countByTrangThai(NgoaiLe.MO);
    }

    @SuppressWarnings("unused")
    private static BigDecimal zero(BigDecimal b) {
        return b == null ? BigDecimal.ZERO : b;
    }
}
