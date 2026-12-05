package com.vnpt.inventory.service;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** So lieu tong quan (dashboard) va bao cao nhap - xuat - ton theo ky. */
@Service
public class BaoCaoService {

    private final ThietBiRepository devices;
    private final LichSuGiaoDichRepository history;
    private final ModelThietBiRepository models;
    private final YeuCauCapPhatRepository requests;
    private final KiemKeRepository kiemKe;
    private final DanhMucLookup lookup;
    private final LoHangRepository loHang;
    private final NgoaiLeRepository ngoaiLe;

    public BaoCaoService(ThietBiRepository devices, LichSuGiaoDichRepository history, ModelThietBiRepository models,
                         YeuCauCapPhatRepository requests, KiemKeRepository kiemKe, DanhMucLookup lookup,
                         LoHangRepository loHang, NgoaiLeRepository ngoaiLe) {
        this.loHang = loHang;
        this.ngoaiLe = ngoaiLe;
        this.devices = devices;
        this.history = history;
        this.models = models;
        this.requests = requests;
        this.kiemKe = kiemKe;
        this.lookup = lookup;
    }

    private static BigDecimal zero(BigDecimal b) {
        return b == null ? BigDecimal.ZERO : b;
    }

    private static long num(Object o) {
        return o == null ? 0L : ((Number) o).longValue();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> tongQuan() {
        Map<String, Object> out = new LinkedHashMap<>();
        LocalDate today = LocalDate.now();

        // 1. Theo trang thai
        Map<String, Long> byStatus = new LinkedHashMap<>();
        TrangThai.THIET_BI.forEach(s -> byStatus.put(s, 0L));
        long tong = 0;
        for (Object[] r : devices.countGroupByTrangThai()) {
            String s = r[0] == null ? "KHAC" : (String) r[0];
            long c = num(r[1]);
            byStatus.merge(s, c, Long::sum);
            tong += c;
        }
        out.put("tongThietBi", tong);
        out.put("theoTrangThai", byStatus);
        out.put("giaTriTonKho", zero(devices.sumGiaNhapByTrangThai(TrangThai.TRONG_KHO)));
        out.put("giaTriDangSuDung", zero(devices.sumGiaNhapByTrangThai(TrangThai.DA_CAP_PHAT)));

        // 2. Bao hanh
        out.put("sapHetBaoHanh", devices.countBaoHanhTrongKhoang(today, today.plusDays(30)));
        out.put("hetBaoHanh", devices.countBaoHanhTrongKhoang(LocalDate.of(1900, 1, 1), today.minusDays(1)));

        // 3. Theo loai (xep chong theo trang thai)
        Map<String, Map<String, Long>> byType = new TreeMap<>();
        for (Object[] r : devices.countGroupByLoaiAndTrangThai()) {
            String loai = r[0] == null ? "Khác" : (String) r[0];
            String tt = r[1] == null ? "KHAC" : (String) r[1];
            byType.computeIfAbsent(loai, k -> new LinkedHashMap<>()).merge(tt, num(r[2]), Long::sum);
        }
        List<Map<String, Object>> theoLoai = new ArrayList<>();
        byType.forEach((loai, m) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("loai", loai);
            TrangThai.THIET_BI.forEach(s -> row.put(s, m.getOrDefault(s, 0L)));
            row.put("tong", m.values().stream().mapToLong(Long::longValue).sum());
            theoLoai.add(row);
        });
        theoLoai.sort((a, b) -> Long.compare((Long) b.get("tong"), (Long) a.get("tong")));
        out.put("theoLoai", theoLoai);

        // 4. Xu huong 12 thang
        YearMonth start = YearMonth.from(today).minusMonths(11);
        Map<YearMonth, long[]> trend = new LinkedHashMap<>();
        for (int i = 0; i < 12; i++) {
            trend.put(start.plusMonths(i), new long[3]);
        }
        for (Object[] r : history.findLoaiVaThoiGianTu(start.atDay(1).atStartOfDay())) {
            String loai = (String) r[0];
            String den = (String) r[1];
            LocalDateTime t = (LocalDateTime) r[2];
            long[] a = trend.get(YearMonth.from(t));
            if (a == null || loai == null) {
                continue;
            }
            if (TrangThai.GD_NHAP.equals(loai)) {
                a[0]++;
            } else if (TrangThai.GD_XUAT.equals(loai)) {
                a[1]++;
            } else if (TrangThai.GD_THU_HOI.equals(loai)) {
                a[2]++;
            }
        }
        DateTimeFormatter mf = DateTimeFormatter.ofPattern("MM/yyyy");
        List<Map<String, Object>> xuHuong = new ArrayList<>();
        trend.forEach((ym, a) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("thang", ym.format(mf));
            row.put("nhap", a[0]);
            row.put("xuat", a[1]);
            row.put("thuHoi", a[2]);
            xuHuong.add(row);
        });
        out.put("xuHuong", xuHuong);

        // 5. Ton kho duoi muc toi thieu
        Map<Long, Long> ton = new HashMap<>();
        devices.countByModelWithTrangThai(TrangThai.TRONG_KHO).forEach(r -> ton.put((Long) r[0], num(r[1])));
        List<Map<String, Object>> thieuHang = new ArrayList<>();
        List<Map<String, Object>> tonTheoModel = new ArrayList<>();
        for (ModelThietBi m : models.findAll()) {
            if (Boolean.FALSE.equals(m.getKichHoat())) {
                continue;
            }
            long t = ton.getOrDefault(m.getId(), 0L);
            int min = m.getTonToiThieu() == null ? 0 : m.getTonToiThieu();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("modelId", m.getId());
            row.put("maModel", m.getMaModel());
            row.put("tenModel", m.getTenModel());
            row.put("loaiThietBi", m.getLoaiThietBi());
            row.put("tonKho", t);
            row.put("tonToiThieu", min);
            tonTheoModel.add(row);
            if (min > 0 && t < min) {
                thieuHang.add(row);
            }
        }
        tonTheoModel.sort((a, b) -> Long.compare((Long) b.get("tonKho"), (Long) a.get("tonKho")));
        thieuHang.sort(Comparator.comparingLong(r -> (Long) r.get("tonKho")));
        out.put("tonTheoModel", tonTheoModel);
        out.put("duoiMucToiThieu", thieuHang);

        // 6. Don vi dang su dung nhieu nhat
        List<Map<String, Object>> donVi = new ArrayList<>();
        for (Object[] r : devices.countDangSuDungTheoDonVi()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("donVi", r[0] == null ? "Chưa xác định" : r[0]);
            row.put("soLuong", num(r[1]));
            donVi.add(row);
        }
        donVi.sort((a, b) -> Long.compare((Long) b.get("soLuong"), (Long) a.get("soLuong")));
        out.put("theoDonVi", donVi.size() > 8 ? donVi.subList(0, 8) : donVi);

        // 7. Theo vi tri kho
        List<Map<String, Object>> viTri = new ArrayList<>();
        for (Object[] r : devices.countTrongKhoTheoViTri()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("viTri", r[0] == null ? "Chưa xếp vị trí" : r[0]);
            row.put("soLuong", num(r[1]));
            viTri.add(row);
        }
        viTri.sort(Comparator.comparing(r -> String.valueOf(r.get("viTri"))));
        out.put("theoViTri", viTri);

        // 8. Hoat dong gan day + viec can xu ly
        out.put("hoatDongGanDay", history.findTop10ByOrderByThoiGianDescIdDesc());
        out.put("yeuCauChoDuyet", requests.countByTrangThai(TrangThai.YC_CHO_DUYET));
        out.put("yeuCauChoXuat", requests.countByTrangThai(TrangThai.YC_DA_DUYET));
        out.put("loHangCho", loHang.countByTrangThaiIn(List.of(LoHang.CHO_NHAN, LoHang.DANG_NHAN)));
        out.put("ngoaiLeMo", ngoaiLe.countByTrangThai(NgoaiLe.MO));
        out.put("kiemKeGanNhat", kiemKe.findFirstByTrangThaiOrderByNgayTaoDesc(KiemKe.HOAN_THANH).orElse(null));
        return out;
    }

    /**
     * Bao cao Nhap - Xuat - Ton theo ky, tinh tu nhat ky giao dich:
     *   Ton cuoi = Ton dau + Nhap moi + Thu hoi ve kho - Xuat cap phat +/- Bien dong khac (bao hong, bao hanh, thanh ly, huy phieu)
     */
    @Transactional(readOnly = true)
    public Map<String, Object> nhapXuatTon(LocalDate tuNgay, LocalDate denNgay) {
        if (tuNgay == null || denNgay == null || denNgay.isBefore(tuNgay)) {
            throw ApiException.badRequest("Khoảng thời gian báo cáo không hợp lệ");
        }
        LocalDateTime from = tuNgay.atStartOfDay();
        LocalDateTime to = denNgay.atTime(LocalTime.MAX);
        DanhMucLookup.Refs refs = lookup.load();

        Map<Long, ThietBi> tbMap = new HashMap<>();
        devices.findAll().forEach(t -> tbMap.put(t.getId(), t));

        // Gom lich su theo thiet bi (da sap xep theo thiet bi, thoi gian)
        Map<Long, List<LichSuGiaoDich>> byDevice = new HashMap<>();
        for (LichSuGiaoDich l : history.findAllDenThoiDiem(to)) {
            if (l.getThietBiId() != null) {
                byDevice.computeIfAbsent(l.getThietBiId(), k -> new ArrayList<>()).add(l);
            }
        }

        Map<String, long[]> rows = new LinkedHashMap<>(); // tonDau, nhap, thuHoi, xuat, khac, tonCuoi
        Map<String, BigDecimal> giaTri = new HashMap<>();
        Map<String, String[]> nhan = new HashMap<>(); // ma, ten, loai

        for (ThietBi t : tbMap.values()) {
            String key;
            ModelThietBi m = t.getModelId() == null ? null : refs.models().get(t.getModelId());
            if (m != null) {
                key = "M" + m.getId();
                nhan.putIfAbsent(key, new String[]{m.getMaModel(), m.getTenModel(), m.getLoaiThietBi()});
            } else {
                key = "L" + t.getLoaiThietBi();
                nhan.putIfAbsent(key, new String[]{"—", t.getLoaiThietBi() + " (chưa gán model)", t.getLoaiThietBi()});
            }
            String stateStart = null;
            String stateEnd = null;
            long nhap = 0;
            long xuat = 0;
            long thuHoi = 0;
            List<LichSuGiaoDich> ls = byDevice.get(t.getId());
            if (ls == null || ls.isEmpty()) {
                // Du lieu cu khong co nhat ky: coi nhu trang thai hien tai tu ngay tao
                LocalDateTime created = t.getNgayTao() == null ? LocalDateTime.MIN : t.getNgayTao();
                if (created.isBefore(from)) {
                    stateStart = t.getTrangThai();
                }
                if (!created.isAfter(to)) {
                    stateEnd = t.getTrangThai();
                }
            } else {
                for (LichSuGiaoDich l : ls) {
                    String den = l.getDenTrangThai() != null ? l.getDenTrangThai() : TrangThai.suyRa(l.getLoaiGiaoDich());
                    if (l.getThoiGian().isBefore(from)) {
                        if (den != null) {
                            stateStart = den;
                            stateEnd = den;
                        }
                        continue;
                    }
                    if (den != null) {
                        stateEnd = den;
                    }
                    String loai = l.getLoaiGiaoDich();
                    if (TrangThai.GD_NHAP.equals(loai)) {
                        nhap++;
                    } else if (TrangThai.GD_XUAT.equals(loai)) {
                        xuat++;
                    } else if (TrangThai.GD_THU_HOI.equals(loai) && TrangThai.TRONG_KHO.equals(den)) {
                        thuHoi++;
                    }
                }
            }
            long dau = TrangThai.TRONG_KHO.equals(stateStart) ? 1 : 0;
            long cuoi = TrangThai.TRONG_KHO.equals(stateEnd) ? 1 : 0;
            if (dau == 0 && cuoi == 0 && nhap == 0 && xuat == 0 && thuHoi == 0) {
                continue;
            }
            long[] a = rows.computeIfAbsent(key, k -> new long[6]);
            a[0] += dau;
            a[1] += nhap;
            a[2] += thuHoi;
            a[3] += xuat;
            a[5] += cuoi;
            if (cuoi == 1 && t.getGiaNhap() != null) {
                giaTri.merge(key, t.getGiaNhap(), BigDecimal::add);
            }
        }

        List<Map<String, Object>> out = new ArrayList<>();
        long[] tong = new long[6];
        BigDecimal tongGiaTri = BigDecimal.ZERO;
        for (Map.Entry<String, long[]> e : rows.entrySet()) {
            long[] a = e.getValue();
            a[4] = a[5] - a[0] - a[1] - a[2] + a[3];
            String[] n = nhan.get(e.getKey());
            BigDecimal gt = giaTri.getOrDefault(e.getKey(), BigDecimal.ZERO);
            Map<String, Object> r = new LinkedHashMap<>();
            r.put("maModel", n[0]);
            r.put("tenModel", n[1]);
            r.put("loaiThietBi", n[2]);
            r.put("tonDau", a[0]);
            r.put("nhap", a[1]);
            r.put("thuHoi", a[2]);
            r.put("xuat", a[3]);
            r.put("khac", a[4]);
            r.put("tonCuoi", a[5]);
            r.put("giaTriTonCuoi", gt);
            out.add(r);
            for (int i = 0; i < 6; i++) {
                tong[i] += a[i];
            }
            tongGiaTri = tongGiaTri.add(gt);
        }
        out.sort(Comparator.comparing((Map<String, Object> r) -> String.valueOf(r.get("loaiThietBi")))
            .thenComparing(r -> String.valueOf(r.get("tenModel"))));
        Map<String, Object> total = new LinkedHashMap<>();
        total.put("tonDau", tong[0]);
        total.put("nhap", tong[1]);
        total.put("thuHoi", tong[2]);
        total.put("xuat", tong[3]);
        total.put("khac", tong[4]);
        total.put("tonCuoi", tong[5]);
        total.put("giaTriTonCuoi", tongGiaTri);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("tuNgay", tuNgay);
        res.put("denNgay", denNgay);
        res.put("dong", out);
        res.put("tong", total);
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> baoHanh(int soNgay) {
        LocalDate today = LocalDate.now();
        DanhMucLookup.Refs refs = lookup.load();
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("sapHetHan", devices.findBaoHanhTrongKhoang(today, today.plusDays(soNgay)).stream()
            .map(t -> lookup.thietBi(t, refs)).toList());
        List<ThietBi> het = devices.findBaoHanhTrongKhoang(today.minusDays(365), today.minusDays(1));
        res.put("tongDaHetHan", het.size());
        // Moi nhat len truoc, gioi han 300 dong de phan hoi nhe (xuat Excel day du qua trang Thiet bi)
        res.put("daHetHan", het.stream().sorted(Comparator.comparing(ThietBi::getHanBaoHanh).reversed()).limit(300)
            .map(t -> lookup.thietBi(t, refs)).toList());
        return res;
    }
}
