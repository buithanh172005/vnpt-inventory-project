package com.vnpt.inventory.service;

import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Tao du lieu mo phong 12 thang van hanh kho (chi chay 1 lan, khong dong vao du lieu dang co).
 * Tat bang bien moi truong SEED_DEMO=false khi dua vao su dung that.
 *
 * Kich ban: ton dau ky -> nhap bo sung dinh ky theo muc ton toi thieu -> xuat cap phat hang ngay cho
 * cac to ky thuat / ha tang / khach hang doanh nghiep (mot phan qua yeu cau cap phat co duyet) ->
 * thu hoi (khach huy dich vu, thay the) -> bao hong, gui bao hanh, nhan ve, thanh ly -> kiem ke.
 */
@Component
@Order(2)
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    public static final String KEY = "demo_seeded";
    public static final String RESET_KEY = "demo_reset_token";

    /** Toan bo bang nghiep vu - dung khi SEED_RESET yeu cau lam moi du lieu demo. */
    private static final String[] TABLES = {
        "chi_tiet_kiem_ke", "kiem_ke", "chi_tiet_yeu_cau", "yeu_cau_cap_phat", "chi_tiet_phieu_xu_ly", "phieu_xu_ly",
        "chi_tiet_phieu_thu_hoi", "phieu_thu_hoi", "chi_tiet_phieu_xuat", "phieu_xuat", "chi_tiet_phieu_nhap", "phieu_nhap",
        "lich_su_giao_dich", "thong_bao_da_doc", "thong_bao", "thiet_bi", "model_thiet_bi", "nha_cung_cap",
        "tai_khoan", "bo_dem", "cau_hinh", "ngoai_le", "chi_tiet_lo_hang", "thung_hang", "lo_hang"};

    private final org.springframework.beans.factory.ObjectProvider<NhanHangService> nhanHang;
    private final TaiKhoanRepository users;
    private final NhaCungCapRepository suppliers;
    private final ModelThietBiRepository models;
    private final ThietBiRepository devices;
    private final PhieuNhapRepository imports;
    private final ChiTietPhieuNhapRepository importItems;
    private final PhieuXuatRepository exports;
    private final ChiTietPhieuXuatRepository exportItems;
    private final PhieuThuHoiRepository recalls;
    private final ChiTietPhieuThuHoiRepository recallItems;
    private final PhieuXuLyRepository handles;
    private final ChiTietPhieuXuLyRepository handleItems;
    private final YeuCauCapPhatRepository requests;
    private final ChiTietYeuCauRepository requestItems;
    private final KiemKeRepository audits;
    private final ChiTietKiemKeRepository auditItems;
    private final LichSuGiaoDichRepository history;
    private final BoDemRepository counters;
    private final CauHinhRepository config;
    private final PasswordEncoder encoder;
    private final PlatformTransactionManager txManager;
    private final JdbcTemplate jdbc;
    private final ThongBaoRepository notices;
    private final ThongBaoDaDocRepository reads;
    private final String resetToken;
    private String pendingResetToken;
    private final boolean enabled;
    private final String demoPassword;

    // ---- trang thai mo phong ----
    private final Random rnd = new Random(20261204L);
    private final Set<String> usedCodes = new HashSet<>();
    private final Set<String> usedSerials = new HashSet<>();
    private final Set<String> usedMaTb = new HashSet<>();
    private final Map<String, Long> docCounter = new HashMap<>();
    private final Map<String, Long> tbCounter = new HashMap<>();
    private final Map<Long, Deque<ThietBi>> stock = new LinkedHashMap<>();
    private final List<ThietBi> issued = new ArrayList<>();
    private final Map<Long, LocalDate> issuedAt = new HashMap<>();
    private final List<ThietBi> broken = new ArrayList<>();
    private final List<Object[]> atWarranty = new ArrayList<>(); // {ThietBi, LocalDate ngayVe}
    private final Map<String, ModelThietBi> modelByMa = new LinkedHashMap<>();
    private final Map<Long, Long> supplierOfModel = new HashMap<>();
    private final Map<Long, String> hangOfSupplier = new HashMap<>();
    private LocalDateTime clock;
    private int countDevices;
    private int countDocs;

    private String THU_KHO;
    private String THU_KHO_2;
    private String TRUONG_KHO;

    private static final String[] DON_VI = {
        "Tổ Kỹ thuật Kiến An 1", "Tổ Kỹ thuật Kiến An 2", "Tổ Kỹ thuật Phù Liễn",
        "Tổ Hạ tầng mạng", "Đài Điều hành mạng Kiến An", "Phòng KH Doanh nghiệp"};
    private static final double[] DON_VI_W = {0.22, 0.22, 0.18, 0.15, 0.08, 0.15};
    private static final String[][] NGUOI_NHAN = {
        {"Lê Văn Hùng", "Trần Quang Vinh", "Ngô Đức Thắng"},
        {"Đỗ Quốc Bảo", "Vũ Minh Tuấn", "Phan Thanh Sơn"},
        {"Bùi Văn Long", "Nguyễn Hữu Phúc", "Đặng Công Minh"},
        {"Hoàng Thị Mai", "Lý Văn Khoa", "Trịnh Xuân Hòa"},
        {"Mai Anh Tú", "Cao Văn Dũng"},
        {"Nguyễn Thu Hà", "Phạm Ngọc Ánh"}};

    public DemoDataSeeder(TaiKhoanRepository users, NhaCungCapRepository suppliers, ModelThietBiRepository models,
                          ThietBiRepository devices, PhieuNhapRepository imports, ChiTietPhieuNhapRepository importItems,
                          PhieuXuatRepository exports, ChiTietPhieuXuatRepository exportItems,
                          PhieuThuHoiRepository recalls, ChiTietPhieuThuHoiRepository recallItems,
                          PhieuXuLyRepository handles, ChiTietPhieuXuLyRepository handleItems,
                          YeuCauCapPhatRepository requests, ChiTietYeuCauRepository requestItems,
                          KiemKeRepository audits, ChiTietKiemKeRepository auditItems,
                          LichSuGiaoDichRepository history, BoDemRepository counters, CauHinhRepository config,
                          PasswordEncoder encoder, PlatformTransactionManager txManager, JdbcTemplate jdbc,
                          ThongBaoRepository notices, ThongBaoDaDocRepository reads,
                          org.springframework.beans.factory.ObjectProvider<NhanHangService> nhanHang,
                          @Value("${app.seed-demo:true}") boolean enabled,
                          @Value("${app.demo-password:Vnpt@2026demo}") String demoPassword,
                          @Value("${app.seed-reset:}") String resetToken) {
        this.users = users;
        this.suppliers = suppliers;
        this.models = models;
        this.devices = devices;
        this.imports = imports;
        this.importItems = importItems;
        this.exports = exports;
        this.exportItems = exportItems;
        this.recalls = recalls;
        this.recallItems = recallItems;
        this.handles = handles;
        this.handleItems = handleItems;
        this.requests = requests;
        this.requestItems = requestItems;
        this.audits = audits;
        this.auditItems = auditItems;
        this.history = history;
        this.counters = counters;
        this.config = config;
        this.encoder = encoder;
        this.txManager = txManager;
        this.jdbc = jdbc;
        this.notices = notices;
        this.reads = reads;
        this.nhanHang = nhanHang;
        this.resetToken = resetToken == null ? "" : resetToken.trim();
        this.enabled = enabled;
        this.demoPassword = demoPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean reset = !resetToken.isEmpty()
            && !resetToken.equals(config.findById(RESET_KEY).map(CauHinh::getGiaTri).orElse(null));
        if (reset) {
            // Lam moi du lieu demo: chi chay 1 lan cho moi gia tri SEED_RESET (luu dau vet trong cau_hinh)
            log.warn("SEED_RESET={} - XOA TOAN BO du lieu va tao lai bo du lieu demo", resetToken);
            try {
                jdbc.execute("TRUNCATE TABLE " + String.join(", ", TABLES) + " RESTART IDENTITY CASCADE");
            } catch (Exception e) {
                log.error("Khong xoa duoc du lieu cu, huy lam moi: {}", e.getMessage());
                return;
            }
            pendingResetToken = resetToken;
        } else {
            if (!enabled) {
                log.info("SEED_DEMO=false - bo qua tao du lieu mau");
                return;
            }
            if (config.existsById(KEY)) {
                return;
            }
        }
        long t0 = System.currentTimeMillis();
        log.info("Dang tao du lieu mo phong 12 thang van hanh kho (chi chay lan dau, khoang 30-90 giay)...");
        try {
            new TransactionTemplate(txManager).executeWithoutResult(s -> seed());
            try {
                new TransactionTemplate(txManager).executeWithoutResult(s -> seedLoHang());
            } catch (Exception e) {
                log.warn("Khong tao duoc lo hang demo: {}", e.getMessage());
            }
            log.info("Hoan tat du lieu mau: {} thiet bi, {} chung tu trong {} giay",
                countDevices, countDocs, (System.currentTimeMillis() - t0) / 1000);
        } catch (Exception e) {
            log.error("Khong tao duoc du lieu mau (he thong van hoat dong binh thuong): {}", e.getMessage(), e);
        }
    }

    // =====================================================================================
    private void seed() {
        LocalDate today = LocalDate.now();
        seedUsers();
        seedCatalog();
        loadExisting();

        LocalDate start = today.minusDays(365);
        LocalDate stopGw240 = today.minusDays(55);
        LocalDate kiemKeDay = today.minusDays(35);
        LocalDate kiemKe2Day = today.minusDays(10);
        boolean kiemKeDone = false;
        boolean kiemKe2Done = false;
        boolean modemDone = false;
        boolean moveDone = false;

        for (LocalDate d = start; d.isBefore(today); d = d.plusDays(1)) {
            if (d.getDayOfWeek() == DayOfWeek.SUNDAY) {
                continue;
            }
            clock = d.atTime(7, 40);
            long idx = ChronoUnit.DAYS.between(start, d);

            receiveWarranty(d);
            if (idx == 0) {
                importRound(d, true, stopGw240);
            } else if (idx % 12 == 4) {
                importRound(d, false, stopGw240);
            }
            double r = rnd.nextDouble();
            int soPhieuXuat = r < 0.30 ? 0 : (r < 0.82 ? 1 : 2);
            if (idx > 2) {
                for (int i = 0; i < soPhieuXuat; i++) {
                    exportRound(d, true);
                }
            }
            if (idx > 25 && rnd.nextDouble() < 0.24) {
                recallRound(d);
            }
            if (idx > 10 && rnd.nextDouble() < 0.07) {
                reportBroken(d);
            }
            if (idx % 21 == 11 && d.isBefore(today.minusDays(4))) {
                sendWarranty(d);
            }
            if (idx % 63 == 50 && d.isBefore(today.minusDays(45))) {
                liquidate(d);
            }
            if (!modemDone && idx >= 100) {
                retireOldModems(d);
                modemDone = true;
            }
            if (!moveDone && idx >= 200) {
                relocate(d, "Kệ A3", "Kệ A4", 24);
                moveDone = true;
            }
            if (!kiemKeDone && !d.isBefore(kiemKeDay)) {
                kiemKe(d, "Kệ A1", false);
                kiemKeDone = true;
            }
            if (!kiemKe2Done && !d.isBefore(kiemKe2Day)) {
                kiemKe(d, "Kệ B1", true);
                kiemKe2Done = true;
            }
        }
        clock = today.minusDays(3).atTime(8, 0);
        cancelledImport(today.minusDays(3));
        clock = today.minusDays(2).atTime(9, 0);
        cancelledExport(today.minusDays(2));
        clock = today.atTime(7, 50);
        kiemKeDangLam(today, "Kệ C1");
        pendingRequests(today);
        extraUsers();
        notificationHistory(today);
        modelByMa.get("MODEM-H108N").setKichHoat(false);
        saveCounters();
        config.save(new CauHinh(KEY, LocalDateTime.now().toString()));
        if (pendingResetToken != null) {
            config.save(new CauHinh(RESET_KEY, pendingResetToken));
        }
    }

    // ------------------------------------------------------------------ danh muc
    private void seedUsers() {
        String[][] list = {
            {"admin", TaiKhoan.ADMIN, "Nguyễn Hoàng Nam", "Phòng Quản trị hệ thống", "nam.nh@vnpt-demo.vn", "0912000001"},
            {"truongkho", TaiKhoan.MANAGER, "Trần Minh Đức", "Kho vật tư Kiến An", "duc.tm@vnpt-demo.vn", "0912000002"},
            {"thukho", TaiKhoan.WAREHOUSE, "Nguyễn Thị Lan", "Kho vật tư Kiến An", "lan.nt@vnpt-demo.vn", "0912000003"},
            {"thukho2", TaiKhoan.WAREHOUSE, "Phạm Văn Toàn", "Kho vật tư Kiến An", "toan.pv@vnpt-demo.vn", "0912000004"},
            {"kythuat01", TaiKhoan.TECHNICIAN, "Lê Văn Hùng", "Tổ Kỹ thuật Kiến An 1", "hung.lv@vnpt-demo.vn", "0912000005"},
            {"kythuat02", TaiKhoan.TECHNICIAN, "Đỗ Quốc Bảo", "Tổ Kỹ thuật Kiến An 2", "bao.dq@vnpt-demo.vn", "0912000006"},
            {"kythuat03", TaiKhoan.TECHNICIAN, "Hoàng Thị Mai", "Tổ Hạ tầng mạng", "mai.ht@vnpt-demo.vn", "0912000007"}};
        String hash = encoder.encode(demoPassword);
        for (String[] u : list) {
            if (users.existsByTenDangNhap(u[0])) {
                continue;
            }
            TaiKhoan t = new TaiKhoan();
            t.setTenDangNhap(u[0]);
            t.setVaiTro(u[1]);
            t.setHoTen(u[2]);
            t.setBoPhan(u[3]);
            t.setEmail(u[4]);
            t.setSoDienThoai(u[5]);
            t.setMatKhau(hash);
            t.setKichHoat(true);
            t.setNgayTao(LocalDateTime.now().minusDays(400));
            users.save(t);
        }
        THU_KHO = "Nguyễn Thị Lan (thukho)";
        THU_KHO_2 = "Phạm Văn Toàn (thukho2)";
        TRUONG_KHO = "Trần Minh Đức (truongkho)";
    }

    private NhaCungCap ncc(String ten, String mst, String lienHe, String sdt, String diaChi, String email) {
        NhaCungCap n = new NhaCungCap();
        n.setTenNcc(ten);
        n.setMaSoThue(mst);
        n.setNguoiLienHe(lienHe);
        n.setSoDienThoai(sdt);
        n.setDiaChi(diaChi);
        n.setEmail(email);
        return suppliers.save(n);
    }

    private ModelThietBi model(String ma, String ten, String loai, String hang, int thangBh, int min, long gia, String moTa) {
        Optional<ModelThietBi> existed = models.findFirstByMaModelIgnoreCase(ma);
        if (existed.isPresent()) {
            return existed.get();
        }
        ModelThietBi m = new ModelThietBi();
        m.setMaModel(ma);
        m.setTenModel(ten);
        m.setLoaiThietBi(loai);
        m.setHangSanXuat(hang);
        m.setSoThangBaoHanh(thangBh);
        m.setTonToiThieu(min);
        m.setDonGia(BigDecimal.valueOf(gia));
        m.setDonViTinh("Chiếc");
        m.setMoTa(moTa);
        m.setKichHoat(true);
        m.setNgayTao(LocalDateTime.now().minusDays(400));
        return models.save(m);
    }

    private void seedCatalog() {
        NhaCungCap n1 = ncc("Công ty CP Thiết bị Viễn thông Đông Dương", "0201234567", "Nguyễn Văn Phát",
            "0225 3812 456", "Số 12 Lạch Tray, phường Ngô Quyền, TP. Hải Phòng", "kinhdoanh@dongduongtel.vn");
        NhaCungCap n2 = ncc("Công ty TNHH Giải pháp Mạng Sao Việt", "0109876543", "Trần Thị Hồng",
            "024 3974 1122", "Số 88 Láng Hạ, Đống Đa, Hà Nội", "sales@saovietnet.vn");
        NhaCungCap n3 = ncc("Công ty CP Công nghệ Viễn thông Duyên Hải", "0201345678", "Lê Minh Quân",
            "0225 3930 556", "Số 45 Trần Nguyên Hãn, phường Lê Chân, TP. Hải Phòng", "info@duyenhaitech.vn");
        NhaCungCap n4 = ncc("Công ty TNHH Hạ tầng Số Hưng Thịnh", "0202556677", "Phạm Đức Anh",
            "0225 3622 778", "Số 210 Hùng Vương, phường Hồng Bàng, TP. Hải Phòng", "contact@hungthinhdigital.vn");
        NhaCungCap n5 = ncc("Công ty CP Phân phối Thiết bị Điện - Mạng Ánh Dương", "0108889990", "Võ Thị Thanh",
            "024 3555 6688", "Số 5 Phạm Hùng, Nam Từ Liêm, Hà Nội", "order@anhduongnet.vn");
        List.of(n1, n2, n3, n4, n5).forEach(n -> hangOfSupplier.put(n.getId(), n.getTenNcc()));
        // Nha cung cap moi ky hop dong, chua phat sinh giao dich (co the xoa de demo rang buoc)
        ncc("Công ty TNHH Viễn thông Bắc Hà", "0107778889", "Đinh Quang Huy", "024 3666 9900",
            "Số 18 Trần Duy Hưng, Cầu Giấy, Hà Nội", "huy.dq@bachatelecom.vn");

        Object[][] defs = {
            {"ONT-F670L", "ONT GPON ZTE F670L", "ONT", "ZTE", 24, 80, 650_000L, "ONT GPON 4 cổng LAN, Wi-Fi 2.4/5GHz", n1},
            {"ONT-HG8145V5", "ONT GPON Huawei HG8145V5", "ONT", "Huawei", 24, 80, 720_000L, "ONT GPON 4GE, Wi-Fi AC1200", n2},
            {"ONT-GW040H", "ONT GPON iGate GW040-H", "ONT", "VNPT Technology", 18, 60, 590_000L, "ONT GPON sản xuất trong nước", n3},
            {"ONT-GW240", "ONT Wi-Fi 6 iGate GW240", "ONT", "VNPT Technology", 24, 40, 980_000L, "ONT GPON Wi-Fi 6 AX1800", n3},
            {"MESH-EW12ST", "Wi-Fi Mesh iGate EW12ST", "Wi-Fi Mesh", "VNPT Technology", 12, 40, 520_000L, "Bộ phát Wi-Fi Mesh mở rộng vùng phủ", n3},
            {"STB-SMARTBOX", "SmartBox MyTV 4K", "Set-top box", "VNPT Technology", 24, 50, 850_000L, "Đầu thu truyền hình IPTV 4K", n3},
            {"SW-C2960X", "Switch Cisco Catalyst 2960X-24TS-L", "Switch", "Cisco", 36, 5, 21_500_000L, "Switch Layer 2, 24 cổng GE, 4 SFP", n4},
            {"SW-S5735", "Switch Huawei S5735-L24T4X", "Switch", "Huawei", 36, 5, 18_900_000L, "Switch truy nhập 24GE, 4x10GE SFP+", n2},
            {"RT-ISR4331", "Router Cisco ISR4331", "Router", "Cisco", 36, 2, 42_000_000L, "Router doanh nghiệp, 3 cổng WAN/LAN GE", n4},
            {"OLT-MA5800X7", "OLT Huawei MA5800-X7", "OLT", "Huawei", 60, 1, 285_000_000L, "OLT GPON 7 khe card dịch vụ", n2},
            {"SFP-1G-LX", "Module quang SFP 1.25G LX 10km", "Module quang", "Huawei", 12, 30, 450_000L, "Module SFP single-mode 1310nm", n5},
            {"UPS-SMT1500", "UPS APC Smart-UPS 1500VA", "UPS", "APC", 24, 3, 14_800_000L, "Bộ lưu điện line-interactive 1500VA", n5},
            {"MODEM-H108N", "Modem ADSL ZTE ZXV10 H108N", "Modem", "ZTE", 12, 0, 280_000L, "Thiết bị thế hệ cũ - đã ngừng cấp mới", n1}};
        for (Object[] d : defs) {
            ModelThietBi m = model((String) d[0], (String) d[1], (String) d[2], (String) d[3], (Integer) d[4],
                (Integer) d[5], (Long) d[6], (String) d[7]);
            modelByMa.put(m.getMaModel(), m);
            supplierOfModel.put(m.getId(), ((NhaCungCap) d[8]).getId());
            stock.put(m.getId(), new ArrayDeque<>());
        }
    }

    private void loadExisting() {
        imports.findAll().forEach(p -> usedCodes.add(p.getMaPhieu()));
        exports.findAll().forEach(p -> usedCodes.add(p.getMaPhieu()));
        recalls.findAll().forEach(p -> usedCodes.add(p.getMaPhieu()));
        handles.findAll().forEach(p -> usedCodes.add(p.getMaPhieu()));
        requests.findAll().forEach(p -> usedCodes.add(p.getMaYeuCau()));
        audits.findAll().forEach(p -> usedCodes.add(p.getMaPhieu()));
        devices.findAll().forEach(t -> {
            usedSerials.add(t.getSerialNumber() == null ? "" : t.getSerialNumber().toUpperCase(Locale.ROOT));
            usedMaTb.add(t.getMaThietBi());
        });
        counters.findAll().forEach(b -> {
            if (b.getKhoa().startsWith("TB-")) {
                tbCounter.put(b.getKhoa(), b.getGiaTri());
            } else {
                docCounter.put(b.getKhoa(), b.getGiaTri());
            }
        });
    }

    private void saveCounters() {
        Map<String, Long> all = new HashMap<>(docCounter);
        all.putAll(tbCounter);
        all.forEach((k, v) -> {
            BoDem b = counters.findById(k).orElseGet(() -> new BoDem(k, 0L));
            b.setGiaTri(Math.max(b.getGiaTri(), v));
            counters.save(b);
        });
    }

    // ------------------------------------------------------------------ tien ich
    private String code(String prefix, LocalDate d) {
        String key = prefix + "-" + d.getYear();
        String ma;
        do {
            long n = docCounter.merge(key, 1L, Long::sum);
            ma = String.format("%s-%d-%04d", prefix, d.getYear(), n);
        } while (usedCodes.contains(ma));
        usedCodes.add(ma);
        countDocs++;
        return ma;
    }

    private String maTb(String loai) {
        String prefix = MaSoService.tienToLoai(loai);
        String ma;
        do {
            long n = tbCounter.merge("TB-" + prefix, 1L, Long::sum);
            ma = String.format("%s-%06d", prefix, n);
        } while (usedMaTb.contains(ma));
        usedMaTb.add(ma);
        return ma;
    }

    private static final String HEX = "0123456789ABCDEF";
    private static final String ALNUM = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";

    private String rand(String chars, int n) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) {
            sb.append(chars.charAt(rnd.nextInt(chars.length())));
        }
        return sb.toString();
    }

    private String serial(ModelThietBi m, LocalDate d) {
        String s;
        do {
            String hang = m.getHangSanXuat();
            String yy = String.format("%02d", d.getYear() % 100);
            s = switch (hang) {
                case "ZTE" -> "ZTEG" + rand(HEX, 8);
                case "VNPT Technology" -> "VNPT" + rand(HEX, 8);
                case "Cisco" -> "FOC" + yy + String.format("%02d", 1 + rnd.nextInt(52)) + rand(ALNUM, 4);
                case "APC" -> "AS" + yy + rand("0123456789", 8);
                default -> m.getLoaiThietBi().equals("ONT") ? "48575443" + rand(HEX, 8) : "2102" + yy + rand(ALNUM, 10);
            };
        } while (usedSerials.contains(s));
        usedSerials.add(s);
        return s;
    }

    private LocalDateTime tick() {
        clock = clock.plusMinutes(5 + rnd.nextInt(40));
        if (clock.getHour() >= 17) {
            clock = clock.withHour(16).withMinute(30 + rnd.nextInt(29));
        }
        return clock;
    }

    private int between(int a, int b) {
        return b <= a ? a : a + rnd.nextInt(b - a + 1);
    }

    private void log(ThietBi t, String loai, String tu, String den, String maPhieu, String ghiChu, String nguoi,
                     LocalDateTime time) {
        LichSuGiaoDich l = new LichSuGiaoDich();
        l.setThietBiId(t.getId());
        l.setSerialNumber(t.getSerialNumber());
        l.setLoaiGiaoDich(loai);
        l.setTuTrangThai(tu);
        l.setDenTrangThai(den);
        l.setMaPhieu(maPhieu);
        l.setGhiChu(ghiChu);
        l.setNguoiThucHien(nguoi);
        l.setThoiGian(time);
        history.save(l);
    }

    private String viTri(ModelThietBi m, int phieuSo) {
        return switch (m.getLoaiThietBi()) {
            case "ONT" -> "Kệ A" + (1 + phieuSo % 4);
            case "Wi-Fi Mesh" -> "Kệ B1";
            case "Set-top box" -> "Kệ B2";
            case "Switch", "Router" -> "Kệ C1";
            case "Module quang" -> "Kệ C2";
            default -> "Kệ D1";
        };
    }

    private String thuKho() {
        return rnd.nextDouble() < 0.7 ? THU_KHO : THU_KHO_2;
    }

    // ------------------------------------------------------------------ nghiep vu mo phong
    private void importRound(LocalDate d, boolean opening, LocalDate stopGw240) {
        Map<Long, List<Object[]>> bySupplier = new LinkedHashMap<>();
        for (ModelThietBi m : modelByMa.values()) {
            int min = m.getTonToiThieu();
            int ton = stock.get(m.getId()).size();
            int qty;
            if (opening) {
                qty = m.getMaModel().equals("MODEM-H108N") ? 18 : (int) Math.round(min * 2.2) + between(0, Math.max(1, min / 3));
            } else {
                if (ton >= min * 1.6) {
                    continue;
                }
                if (m.getMaModel().equals("ONT-GW240") && !d.isBefore(stopGw240)) {
                    continue; // mo phong nha cung cap cham giao -> canh bao duoi muc toi thieu
                }
                if (m.getMaModel().equals("MODEM-H108N")
                    || (m.getMaModel().equals("UPS-SMT1500") && !d.isBefore(LocalDate.now().minusDays(100)))
                    || (m.getMaModel().equals("RT-ISR4331") && !d.isBefore(LocalDate.now().minusDays(130)))) {
                    continue; // model ngung nhap / nha cung cap het hang -> tao tinh huong het hang, duoi dinh muc
                }
                if (m.getMaModel().equals("OLT-MA5800X7") && rnd.nextDouble() < 0.7) {
                    continue;
                }
                qty = Math.max(min * 2 - ton, 1) + between(0, Math.max(1, min / 2));
            }
            qty = Math.min(qty, 220);
            bySupplier.computeIfAbsent(supplierOfModel.get(m.getId()), k -> new ArrayList<>()).add(new Object[]{m, qty});
        }
        int phieuSo = 0;
        for (Map.Entry<Long, List<Object[]>> e : bySupplier.entrySet()) {
            LocalDateTime time = tick();
            String nguoi = thuKho();
            PhieuNhap p = new PhieuNhap();
            p.setMaPhieu(code("PN", d));
            p.setNgayNhap(d);
            p.setNhaCungCapId(e.getKey());
            p.setSoChungTu("HĐ " + rand("0123456789", 7) + "/" + d.getYear());
            p.setNguoiGiao(new String[]{"Nguyễn Văn Phát", "Trần Thị Hồng", "Lê Minh Quân", "Phạm Đức Anh", "Võ Thị Thanh"}[rnd.nextInt(5)]);
            p.setGhiChu(opening ? "Tồn đầu kỳ chuyển sang hệ thống" : "Nhập bổ sung theo kế hoạch mua sắm tháng " + d.getMonthValue());
            p.setNguoiTao(nguoi);
            p.setTrangThai(TrangThai.PHIEU_HOAN_THANH);
            p.setNgayTao(time);
            p = imports.save(p);
            int total = 0;
            BigDecimal tong = BigDecimal.ZERO;
            for (Object[] item : e.getValue()) {
                ModelThietBi m = (ModelThietBi) item[0];
                int qty = (Integer) item[1];
                long base = m.getDonGia().longValue();
                long gia = Math.round(base * (0.95 + rnd.nextDouble() * 0.1) / 1000.0) * 1000;
                for (int i = 0; i < qty; i++) {
                    ThietBi t = new ThietBi();
                    t.setSerialNumber(serial(m, d));
                    t.setMaThietBi(maTb(m.getLoaiThietBi()));
                    t.setTenThietBi(m.getTenModel());
                    t.setLoaiThietBi(m.getLoaiThietBi());
                    t.setModelId(m.getId());
                    t.setTrangThai(TrangThai.TRONG_KHO);
                    t.setViTriKho(viTri(m, phieuSo + i / 60));
                    // Ton dau ky duoc mua rai rac tu truoc -> han bao hanh trai deu (co cai da het, co cai con lau)
                    LocalDate muaNgay = opening ? d.minusDays(20 + rnd.nextInt(520)) : d;
                    if (m.getMaModel().equals("MODEM-H108N")) {
                        muaNgay = d.minusDays(500);
                    }
                    t.setHanBaoHanh(muaNgay.plusMonths(m.getSoThangBaoHanh()));
                    t.setGiaNhap(BigDecimal.valueOf(gia));
                    t.setNhaCungCapId(e.getKey());
                    t.setNgayNhap(d);
                    t.setNgayTao(time);
                    t = devices.save(t);
                    importItems.save(new ChiTietPhieuNhap(p.getId(), t.getId(), t.getSerialNumber()));
                    log(t, TrangThai.GD_NHAP, null, TrangThai.TRONG_KHO, p.getMaPhieu(),
                        "Nhập kho theo phiếu " + p.getMaPhieu(), nguoi, time);
                    stock.get(m.getId()).addLast(t);
                    total++;
                    tong = tong.add(t.getGiaNhap());
                    countDevices++;
                }
            }
            p.setSoLuong(total);
            p.setTongGiaTri(tong);
            imports.save(p);
            phieuSo++;
        }
    }

    private int pickDonVi() {
        double r = rnd.nextDouble();
        double acc = 0;
        for (int i = 0; i < DON_VI_W.length; i++) {
            acc += DON_VI_W[i];
            if (r < acc) {
                return i;
            }
        }
        return 0;
    }

    private List<ThietBi> take(String maModel, int qty, LocalDate d) {
        List<ThietBi> out = new ArrayList<>();
        ModelThietBi m = modelByMa.get(maModel);
        Deque<ThietBi> q = stock.get(m.getId());
        while (out.size() < qty && !q.isEmpty() && q.peekFirst().getNgayNhap().isBefore(d)) {
            out.add(q.pollFirst());
        }
        return out;
    }

    private void exportRound(LocalDate d, boolean allowRequest) {
        int dv = pickDonVi();
        List<ThietBi> basket = new ArrayList<>();
        String mucDich;
        String khachHang = null;
        if (dv <= 2) {
            mucDich = "Lắp đặt dịch vụ cho khách hàng";
            String[] onts = {"ONT-F670L", "ONT-HG8145V5", "ONT-GW040H"};
            basket.addAll(take(onts[rnd.nextInt(3)], between(3, 9), d));
            if (rnd.nextDouble() < 0.4) basket.addAll(take(onts[rnd.nextInt(3)], between(1, 4), d));
            if (rnd.nextDouble() < 0.55) basket.addAll(take("MESH-EW12ST", between(1, 4), d));
            if (rnd.nextDouble() < 0.6) basket.addAll(take("STB-SMARTBOX", between(1, 5), d));
            if (rnd.nextDouble() < 0.2) basket.addAll(take("ONT-GW240", between(1, 3), d));
            khachHang = "Lô lắp đặt " + d.getDayOfMonth() + "/" + d.getMonthValue() + " - " + between(4, 15) + " thuê bao FiberVNN";
        } else if (dv == 3) {
            mucDich = "Mở rộng / nâng cấp hạ tầng mạng";
            basket.addAll(take("SFP-1G-LX", between(4, 10), d));
            if (rnd.nextDouble() < 0.45) basket.addAll(take(rnd.nextBoolean() ? "SW-C2960X" : "SW-S5735", between(1, 2), d));
            if (rnd.nextDouble() < 0.25) basket.addAll(take("UPS-SMT1500", 1, d));
            if (rnd.nextDouble() < 0.04) basket.addAll(take("OLT-MA5800X7", 1, d));
        } else if (dv == 4) {
            mucDich = "Thay thế thiết bị lỗi tại nhà trạm";
            basket.addAll(take(rnd.nextBoolean() ? "SW-C2960X" : "SW-S5735", 1, d));
            if (rnd.nextDouble() < 0.3) basket.addAll(take("RT-ISR4331", 1, d));
            basket.addAll(take("SFP-1G-LX", between(2, 6), d));
        } else {
            mucDich = "Lắp đặt cho khách hàng doanh nghiệp";
            basket.addAll(take("ONT-GW240", between(1, 4), d));
            basket.addAll(take("MESH-EW12ST", between(2, 5), d));
            if (rnd.nextDouble() < 0.3) basket.addAll(take(rnd.nextBoolean() ? "SW-C2960X" : "SW-S5735", 1, d));
            if (rnd.nextDouble() < 0.15) basket.addAll(take("RT-ISR4331", 1, d));
            khachHang = new String[]{"Trường Đại học Hải Phòng", "Trường THPT Kiến An", "Bệnh viện Kiến An",
                "UBND phường Kiến An", "UBND phường Phù Liễn", "Công ty TNHH Logistics Kiến An"}[rnd.nextInt(6)];
        }
        if (basket.isEmpty()) {
            return;
        }
        String donVi = DON_VI[dv];
        String nguoiNhan = NGUOI_NHAN[dv][rnd.nextInt(NGUOI_NHAN[dv].length)];
        String nguoi = thuKho();

        YeuCauCapPhat yc = null;
        if (allowRequest && dv <= 3 && rnd.nextDouble() < 0.5) {
            String[] techs = {"kythuat01", "kythuat02", "kythuat01", "kythuat03"};
            String[] techNames = {"Lê Văn Hùng", "Đỗ Quốc Bảo", "Lê Văn Hùng", "Hoàng Thị Mai"};
            int k = Math.min(dv, 3);
            yc = new YeuCauCapPhat();
            yc.setMaYeuCau(code("YC", d.minusDays(1)));
            yc.setNguoiYeuCau(techs[k]);
            yc.setHoTenNguoiYeuCau(techNames[k]);
            nguoiNhan = techNames[k];
            yc.setBoPhan(donVi);
            yc.setMucDich(mucDich);
            yc.setKhachHang(khachHang);
            yc.setNgayCan(d);
            yc.setTrangThai(TrangThai.YC_DA_XUAT);
            yc.setNguoiDuyet("Trần Minh Đức");
            yc.setNgayDuyet(d.atTime(7, 30 + rnd.nextInt(25)));
            yc.setGhiChuDuyet(rnd.nextDouble() < 0.5 ? "Đồng ý, ưu tiên xuất trong ngày" : null);
            yc.setNgayTao(d.minusDays(1).atTime(15, rnd.nextInt(59)));
            yc = requests.save(yc);
            Map<Long, Integer> gop = new LinkedHashMap<>();
            for (ThietBi t : basket) {
                gop.merge(t.getModelId(), 1, Integer::sum);
            }
            for (Map.Entry<Long, Integer> g : gop.entrySet()) {
                requestItems.save(new ChiTietYeuCau(yc.getId(), g.getKey(), g.getValue()));
            }
        }

        LocalDateTime time = tick();
        PhieuXuat p = new PhieuXuat();
        p.setMaPhieu(code("PX", d));
        p.setNgayXuat(d);
        p.setNguoiNhan(nguoiNhan);
        p.setBoPhan(donVi);
        p.setMucDich(mucDich);
        p.setKhachHang(khachHang);
        p.setYeuCauId(yc == null ? null : yc.getId());
        p.setNguoiTao(nguoi);
        p.setSoLuong(basket.size());
        p.setTrangThai(TrangThai.PHIEU_HOAN_THANH);
        p.setNgayTao(time);
        p = exports.save(p);
        if (yc != null) {
            yc.setPhieuXuatId(p.getId());
            requests.save(yc);
        }
        for (ThietBi t : basket) {
            exportItems.save(new ChiTietPhieuXuat(p.getId(), t.getId(), t.getSerialNumber()));
            t.setTrangThai(TrangThai.DA_CAP_PHAT);
            t.setNguoiDangGiu(nguoiNhan);
            t.setDonViSuDung(donVi);
            log(t, TrangThai.GD_XUAT, TrangThai.TRONG_KHO, TrangThai.DA_CAP_PHAT, p.getMaPhieu(),
                "Cấp phát cho " + nguoiNhan + " - " + donVi + (khachHang == null ? "" : " | KH: " + khachHang), nguoi, time);
            issued.add(t);
            issuedAt.put(t.getId(), d);
        }
    }

    private void recallRound(LocalDate d) {
        List<ThietBi> candidates = issued.stream()
            .filter(t -> !issuedAt.get(t.getId()).isAfter(d.minusDays(20)))
            .toList();
        if (candidates.isEmpty()) {
            return;
        }
        ThietBi first = candidates.get(rnd.nextInt(candidates.size()));
        String donVi = first.getDonViSuDung();
        List<ThietBi> group = new ArrayList<>();
        group.add(first);
        int want = between(1, 5);
        for (ThietBi t : candidates) {
            if (group.size() >= want) {
                break;
            }
            if (t != first && Objects.equals(t.getDonViSuDung(), donVi) && rnd.nextDouble() < 0.5) {
                group.add(t);
            }
        }
        String[] lyDos = {"Khách hàng hủy dịch vụ", "Thay thế thiết bị lỗi", "Hết nhu cầu sử dụng", "Nâng cấp thiết bị mới"};
        String lyDo = lyDos[rnd.nextInt(lyDos.length)];
        boolean thayThe = lyDo.startsWith("Thay thế");
        LocalDateTime time = tick();
        String nguoi = thuKho();
        PhieuThuHoi p = new PhieuThuHoi();
        p.setMaPhieu(code("TH", d));
        p.setNgayThuHoi(d);
        p.setNguoiTra(first.getNguoiDangGiu());
        p.setBoPhan(donVi);
        p.setLyDo(lyDo);
        p.setNguoiTiepNhan(nguoi);
        p.setSoLuong(group.size());
        p.setNgayTao(time);
        p = recalls.save(p);
        int hong = 0;
        for (ThietBi t : group) {
            boolean isHong = thayThe || rnd.nextDouble() < 0.2;
            ChiTietPhieuThuHoi c = new ChiTietPhieuThuHoi();
            c.setPhieuThuHoiId(p.getId());
            c.setThietBiId(t.getId());
            c.setSerialNumber(t.getSerialNumber());
            c.setTinhTrang(isHong ? "HONG" : "TOT");
            c.setGhiChu(isHong ? new String[]{"Không lên nguồn", "Mất tín hiệu PON", "Wi-Fi chập chờn", "Hỏng cổng LAN"}[rnd.nextInt(4)] : null);
            recallItems.save(c);
            String holder = t.getNguoiDangGiu();
            t.setNguoiDangGiu(null);
            t.setDonViSuDung(null);
            String den = isHong ? TrangThai.HONG : TrangThai.TRONG_KHO;
            t.setTrangThai(den);
            log(t, TrangThai.GD_THU_HOI, TrangThai.DA_CAP_PHAT, den, p.getMaPhieu(),
                "Thu hồi từ " + holder + " | Tình trạng: " + (isHong ? "HỎNG - " + c.getGhiChu() : "tốt"), nguoi, time);
            issued.remove(t);
            issuedAt.remove(t.getId());
            if (isHong) {
                broken.add(t);
                hong++;
            } else {
                stock.get(t.getModelId()).addLast(t);
            }
        }
        p.setSoLuongHong(hong);
        recalls.save(p);
    }

    private PhieuXuLy handle(String loai, String prefix, LocalDate d, String doiTac, String soBienBan, String ghiChu,
                             String nguoi, LocalDateTime time, int soLuong) {
        PhieuXuLy p = new PhieuXuLy();
        p.setLoai(loai);
        p.setMaPhieu(code(prefix, d));
        p.setNgayXuLy(d);
        p.setDoiTac(doiTac);
        p.setSoBienBan(soBienBan);
        p.setGhiChu(ghiChu);
        p.setNguoiTao(nguoi);
        p.setSoLuong(soLuong);
        p.setNgayTao(time);
        return handles.save(p);
    }

    private void handleItem(PhieuXuLy p, ThietBi t, String tu, String den, String ghiChu, String nguoi, LocalDateTime time) {
        ChiTietPhieuXuLy c = new ChiTietPhieuXuLy();
        c.setPhieuXuLyId(p.getId());
        c.setThietBiId(t.getId());
        c.setSerialNumber(t.getSerialNumber());
        c.setTuTrangThai(tu);
        c.setDenTrangThai(den);
        c.setGhiChu(ghiChu);
        handleItems.save(c);
        t.setTrangThai(den);
        log(t, p.getLoai(), tu, den, p.getMaPhieu(),
            PhieuXuLyService.TEN_LOAI.get(p.getLoai()) + (p.getDoiTac() == null ? "" : " | Đối tác: " + p.getDoiTac())
                + (ghiChu == null ? "" : " | " + ghiChu), nguoi, time);
    }

    private void reportBroken(LocalDate d) {
        List<ThietBi> pool = new ArrayList<>();
        for (String ma : List.of("ONT-F670L", "ONT-HG8145V5", "ONT-GW040H", "STB-SMARTBOX")) {
            Deque<ThietBi> q = stock.get(modelByMa.get(ma).getId());
            q.stream().filter(t -> t.getNgayNhap().isBefore(d.minusDays(7))).limit(30).forEach(pool::add);
        }
        if (pool.isEmpty()) {
            return;
        }
        ThietBi t = pool.get(rnd.nextInt(pool.size()));
        stock.get(t.getModelId()).remove(t);
        LocalDateTime time = tick();
        String nguoi = thuKho();
        PhieuXuLy p = handle(PhieuXuLy.BAO_HONG, "BHG", d, null, null, "Phát hiện lỗi khi kiểm tra trước xuất kho",
            nguoi, time, 1);
        handleItem(p, t, TrangThai.TRONG_KHO, TrangThai.HONG, "Lỗi phần cứng, không khởi động", nguoi, time);
        broken.add(t);
    }

    private String trungTamBaoHanh(ThietBi t) {
        ModelThietBi m = modelByMa.values().stream().filter(x -> x.getId().equals(t.getModelId())).findFirst().orElse(null);
        String hang = m == null ? "hãng" : m.getHangSanXuat();
        return "Trung tâm bảo hành ủy quyền " + hang;
    }

    private void sendWarranty(LocalDate d) {
        List<ThietBi> eligible = broken.stream().filter(t -> t.getHanBaoHanh() != null && !t.getHanBaoHanh().isBefore(d))
            .limit(15).toList();
        if (eligible.isEmpty()) {
            return;
        }
        LocalDateTime time = tick();
        String nguoi = thuKho();
        PhieuXuLy p = handle(PhieuXuLy.GUI_BAO_HANH, "GBH", d, trungTamBaoHanh(eligible.get(0)),
            "BB-GBH/" + d.getMonthValue() + "-" + between(10, 99), "Gửi bảo hành định kỳ thiết bị lỗi còn hạn",
            nguoi, time, eligible.size());
        for (ThietBi t : eligible) {
            handleItem(p, t, TrangThai.HONG, TrangThai.DANG_BAO_HANH, null, nguoi, time);
            broken.remove(t);
            atWarranty.add(new Object[]{t, d.plusDays(between(12, 25))});
        }
    }

    private void receiveWarranty(LocalDate d) {
        List<Object[]> due = atWarranty.stream().filter(a -> !((LocalDate) a[1]).isAfter(d)).toList();
        if (due.isEmpty()) {
            return;
        }
        LocalDateTime time = tick();
        String nguoi = thuKho();
        PhieuXuLy p = handle(PhieuXuLy.NHAN_BAO_HANH, "NBH", d, trungTamBaoHanh((ThietBi) due.get(0)[0]), null,
            "Nhận thiết bị bảo hành về kho", nguoi, time, due.size());
        for (Object[] a : due) {
            ThietBi t = (ThietBi) a[0];
            boolean ok = rnd.nextDouble() < 0.82;
            handleItem(p, t, TrangThai.DANG_BAO_HANH, ok ? TrangThai.TRONG_KHO : TrangThai.HONG,
                ok ? "Đã sửa / thay mới" : "Hãng từ chối bảo hành (lỗi do va đập)", nguoi, time);
            if (ok) {
                stock.get(t.getModelId()).addLast(t);
            } else {
                broken.add(t);
                t.setGhiChu("Hãng từ chối bảo hành");
            }
        }
        atWarranty.removeAll(due);
    }

    private void liquidate(LocalDate d) {
        List<ThietBi> list = broken.stream()
            .filter(t -> t.getHanBaoHanh() == null || t.getHanBaoHanh().isBefore(d) || "Hãng từ chối bảo hành".equals(t.getGhiChu()))
            .limit(25).toList();
        if (list.isEmpty()) {
            return;
        }
        LocalDateTime time = tick();
        PhieuXuLy p = handle(PhieuXuLy.THANH_LY, "TL", d, "Công ty TNHH Thu mua Phế liệu Điện tử Minh Tâm",
            between(10, 99) + "/QĐ-KHO", "Thanh lý thiết bị hỏng hết hạn bảo hành theo quyết định", TRUONG_KHO,
            time, list.size());
        for (ThietBi t : list) {
            handleItem(p, t, TrangThai.HONG, TrangThai.DA_THANH_LY, null, TRUONG_KHO, time);
            broken.remove(t);
        }
    }

    private ChiTietKiemKe kkItem(Long kkId, String serial, Long tbId, String ketQua, String ghiChu, LocalDateTime t) {
        ChiTietKiemKe c = new ChiTietKiemKe();
        c.setKiemKeId(kkId);
        c.setSerialNumber(serial);
        c.setThietBiId(tbId);
        c.setKetQua(ketQua);
        c.setGhiChu(ghiChu);
        c.setThoiGianQuet(t);
        return auditItems.save(c);
    }

    /** Kiem ke da chot. lech=true: co 2 thiet bi THIEU (chua tim thay) va 2 ma THUA (lech so sach). */
    private void kiemKe(LocalDate d, String phamVi, boolean lech) {
        List<ThietBi> expected = new ArrayList<>();
        stock.values().forEach(q -> q.stream().filter(t -> phamVi.equals(t.getViTriKho())).forEach(expected::add));
        LocalDateTime time = tick();
        KiemKe k = new KiemKe();
        k.setMaPhieu(code("KK", d));
        k.setNgayKiemKe(d);
        k.setPhamVi(phamVi);
        k.setTrangThai(KiemKe.HOAN_THANH);
        k.setNguoiTao(THU_KHO);
        k.setGhiChu(lech ? "Kiểm kê đột xuất sau khi sắp xếp lại kệ" : "Kiểm kê định kỳ quý");
        k.setNgayTao(time);
        k.setNgayHoanThanh(time.plusHours(2));
        k = audits.save(k);
        int thieu = lech ? Math.min(2, expected.size()) : 0;
        LocalDateTime scan = time;
        for (int i = thieu; i < expected.size(); i++) {
            scan = scan.plusSeconds(4 + rnd.nextInt(8));
            kkItem(k.getId(), expected.get(i).getSerialNumber(), expected.get(i).getId(), ChiTietKiemKe.KHOP, null, scan);
        }
        int thua = 0;
        if (lech) {
            if (!issued.isEmpty()) {
                ThietBi x = issued.get(rnd.nextInt(issued.size()));
                kkItem(k.getId(), x.getSerialNumber(), x.getId(), ChiTietKiemKe.THUA,
                    "Sổ sách đang ở trạng thái \"Đã cấp phát\" - " + x.getNguoiDangGiu(), scan.plusSeconds(9));
                thua++;
            }
            kkItem(k.getId(), "ZTEG" + rand(HEX, 8), null, ChiTietKiemKe.THUA, "Không có trong hệ thống", scan.plusSeconds(20));
            thua++;
            for (int i = 0; i < thieu; i++) {
                ThietBi t = expected.get(i);
                kkItem(k.getId(), t.getSerialNumber(), t.getId(), ChiTietKiemKe.THIEU,
                    "Không tìm thấy khi kiểm kê - vị trí " + phamVi, scan.plusMinutes(30));
            }
        }
        k.setSoLuongSoSach(expected.size());
        k.setSoLuongKhop(expected.size() - thieu);
        k.setSoLuongThieu(thieu);
        k.setSoLuongThua(thua);
        audits.save(k);
    }

    /** Dot kiem ke dang lam do: da quet duoc khoang 60% ke. */
    private void kiemKeDangLam(LocalDate d, String phamVi) {
        List<ThietBi> expected = new ArrayList<>();
        stock.values().forEach(q -> q.stream().filter(t -> phamVi.equals(t.getViTriKho())).forEach(expected::add));
        broken.stream().filter(t -> phamVi.equals(t.getViTriKho())).forEach(expected::add);
        KiemKe k = new KiemKe();
        k.setMaPhieu(code("KK", d));
        k.setNgayKiemKe(d);
        k.setPhamVi(phamVi);
        k.setTrangThai(KiemKe.DANG_KIEM);
        k.setNguoiTao(THU_KHO_2);
        k.setGhiChu("Kiểm kê cuối năm - đang thực hiện");
        k.setSoLuongSoSach(expected.size());
        k.setNgayTao(clock);
        k = audits.save(k);
        LocalDateTime scan = clock;
        for (int i = 0; i < expected.size() * 6 / 10; i++) {
            scan = scan.plusSeconds(5 + rnd.nextInt(8));
            kkItem(k.getId(), expected.get(i).getSerialNumber(), expected.get(i).getId(), ChiTietKiemKe.KHOP, null, scan);
        }
    }

    /** Thiet bi the he cu: bao hong hang loat (thanh ly o dot sau vi da het bao hanh). */
    private void retireOldModems(LocalDate d) {
        Deque<ThietBi> q = stock.get(modelByMa.get("MODEM-H108N").getId());
        List<ThietBi> list = new ArrayList<>();
        while (list.size() < 12 && !q.isEmpty()) {
            list.add(q.pollFirst());
        }
        if (list.isEmpty()) {
            return;
        }
        LocalDateTime time = tick();
        PhieuXuLy p = handle(PhieuXuLy.BAO_HONG, "BHG", d, null, null,
            "Rà soát thiết bị thế hệ cũ: không còn tương thích hạ tầng GPON, đề xuất thanh lý", THU_KHO, time, list.size());
        for (ThietBi t : list) {
            handleItem(p, t, TrangThai.TRONG_KHO, TrangThai.HONG, "Thiết bị ADSL lỗi thời", THU_KHO, time);
            broken.add(t);
        }
    }

    /** Dieu chuyen vi tri (sap xep lai ke) - ghi nhat ky CAP_NHAT. */
    private void relocate(LocalDate d, String from, String to, int max) {
        LocalDateTime time = tick();
        int n = 0;
        for (Deque<ThietBi> q : stock.values()) {
            for (ThietBi t : q) {
                if (n >= max) {
                    return;
                }
                if (from.equals(t.getViTriKho())) {
                    t.setViTriKho(to);
                    log(t, TrangThai.GD_CAP_NHAT, TrangThai.TRONG_KHO, TrangThai.TRONG_KHO, null,
                        "Điều chuyển vị trí: " + from + " → " + to + " | Sắp xếp lại kệ ONT", THU_KHO, time);
                    n++;
                }
            }
        }
    }

    /** Phieu nhap bi huy do nhap nham nha cung cap (thiet bi go khoi he thong, chung tu giu lai). */
    private void cancelledImport(LocalDate d) {
        ModelThietBi m = modelByMa.get("SFP-1G-LX");
        LocalDateTime time = tick();
        PhieuNhap p = new PhieuNhap();
        p.setMaPhieu(code("PN", d));
        p.setNgayNhap(d);
        p.setNhaCungCapId(supplierOfModel.get(modelByMa.get("ONT-F670L").getId()));
        p.setSoChungTu("HĐ " + rand("0123456789", 7) + "/" + d.getYear());
        p.setGhiChu("Nhập module quang bổ sung");
        p.setNguoiTao(THU_KHO_2);
        p.setTrangThai(TrangThai.PHIEU_DA_HUY);
        p.setLyDoHuy("Chọn nhầm nhà cung cấp, đã lập lại phiếu đúng — " + TRUONG_KHO);
        p.setNgayTao(time);
        p.setSoLuong(5);
        p.setTongGiaTri(m.getDonGia().multiply(BigDecimal.valueOf(5)));
        p = imports.save(p);
        for (int i = 0; i < 5; i++) {
            ThietBi t = new ThietBi();
            t.setSerialNumber(serial(m, d));
            t.setMaThietBi(maTb(m.getLoaiThietBi()));
            t.setTenThietBi(m.getTenModel());
            t.setLoaiThietBi(m.getLoaiThietBi());
            t.setModelId(m.getId());
            t.setTrangThai(TrangThai.TRONG_KHO);
            t.setViTriKho("Kệ C2");
            t.setNgayNhap(d);
            t.setNgayTao(time);
            t = devices.save(t);
            importItems.save(new ChiTietPhieuNhap(p.getId(), t.getId(), t.getSerialNumber()));
            log(t, TrangThai.GD_NHAP, null, TrangThai.TRONG_KHO, p.getMaPhieu(), "Nhập kho theo phiếu " + p.getMaPhieu(), THU_KHO_2, time);
            log(t, TrangThai.GD_HUY_PHIEU, TrangThai.TRONG_KHO, TrangThai.DA_HUY, p.getMaPhieu(),
                "Hủy phiếu nhập " + p.getMaPhieu() + ": chọn nhầm nhà cung cấp", TRUONG_KHO, time.plusHours(2));
            devices.delete(t);
        }
    }

    /** Phieu xuat bi huy (nguoi nhan khong den lay), thiet bi quay ve kho. */
    private void cancelledExport(LocalDate d) {
        List<ThietBi> list = take("ONT-F670L", 2, d);
        if (list.isEmpty()) {
            return;
        }
        LocalDateTime time = tick();
        PhieuXuat p = new PhieuXuat();
        p.setMaPhieu(code("PX", d));
        p.setNgayXuat(d);
        p.setNguoiNhan("Trần Quang Vinh");
        p.setBoPhan(DON_VI[0]);
        p.setMucDich("Lắp đặt dịch vụ cho khách hàng");
        p.setKhachHang("KH hủy hẹn lắp đặt");
        p.setNguoiTao(THU_KHO);
        p.setSoLuong(list.size());
        p.setTrangThai(TrangThai.PHIEU_DA_HUY);
        p.setLyDoHuy("Khách hàng hủy hẹn lắp đặt, kỹ thuật viên chưa nhận thiết bị — " + TRUONG_KHO);
        p.setNgayTao(time);
        p = exports.save(p);
        for (ThietBi t : list) {
            exportItems.save(new ChiTietPhieuXuat(p.getId(), t.getId(), t.getSerialNumber()));
            log(t, TrangThai.GD_XUAT, TrangThai.TRONG_KHO, TrangThai.DA_CAP_PHAT, p.getMaPhieu(),
                "Cấp phát cho Trần Quang Vinh - " + DON_VI[0], THU_KHO, time);
            log(t, TrangThai.GD_HUY_PHIEU, TrangThai.DA_CAP_PHAT, TrangThai.TRONG_KHO, p.getMaPhieu(),
                "Hủy phiếu xuất " + p.getMaPhieu() + ": khách hàng hủy hẹn", TRUONG_KHO, time.plusHours(3));
            stock.get(t.getModelId()).addLast(t);
        }
    }

    private void extraUsers() {
        if (!users.existsByTenDangNhap("kythuat04")) {
            TaiKhoan t = new TaiKhoan();
            t.setTenDangNhap("kythuat04");
            t.setVaiTro(TaiKhoan.TECHNICIAN);
            t.setHoTen("Vũ Đình Khánh");
            t.setBoPhan("Tổ Kỹ thuật Phù Liễn");
            t.setEmail("khanh.vd@vnpt-demo.vn");
            t.setMatKhau(encoder.encode(demoPassword));
            t.setKichHoat(false);
            t.setNgayTao(LocalDateTime.now().minusDays(380));
            t.setLanDangNhapCuoi(LocalDateTime.now().minusDays(60));
            users.save(t);
        }
        users.findByTenDangNhap("thukho").ifPresent(u -> u.setLanDangNhapCuoi(LocalDateTime.now().minusHours(2)));
        users.findByTenDangNhap("truongkho").ifPresent(u -> u.setLanDangNhapCuoi(LocalDateTime.now().minusHours(5)));
        users.findByTenDangNhap("kythuat01").ifPresent(u -> u.setLanDangNhapCuoi(LocalDateTime.now().minusDays(1)));
    }

    private void notice(String loai, String mucDo, String tieuDe, String noiDung, String lienKet, String nguoiNhan,
                        String vaiTro, LocalDateTime t, String... daDoc) {
        ThongBao n = new ThongBao();
        n.setLoai(loai);
        n.setMucDo(mucDo);
        n.setTieuDe(tieuDe);
        n.setNoiDung(noiDung);
        n.setLienKet(lienKet);
        n.setNguoiNhan(nguoiNhan);
        n.setVaiTroNhan(vaiTro);
        n.setNgayTao(t);
        n = notices.save(n);
        for (String u : daDoc) {
            ThongBaoDaDoc r = new ThongBaoDaDoc(n.getId(), u);
            r.setThoiGian(t.plusMinutes(20));
            reads.save(r);
        }
    }

    /** Lich su thong bao da qua (mot phan da doc) de chuong thong bao co du lieu that. */
    private void notificationHistory(LocalDate today) {
        notice("KIEM_KE", ThongBaoService.WARNING, "Kết quả kiểm kê Kệ B1: có chênh lệch",
            "Thiếu 2 thiết bị, thừa 2 mã so với sổ sách. Cần xác minh và lập biên bản xử lý.", "kiem-ke", null,
            "MANAGER,ADMIN", today.minusDays(10).atTime(16, 40), "truongkho");
        notice("KIEM_KE", ThongBaoService.SUCCESS, "Kết quả kiểm kê Kệ A1: khớp sổ sách",
            "Toàn bộ thiết bị trên kệ khớp với sổ sách.", "kiem-ke", null, "MANAGER,ADMIN",
            today.minusDays(35).atTime(11, 5), "truongkho", "admin");
        notice("CHUNG_TU", ThongBaoService.INFO, "Phiếu xuất bị hủy",
            "Một phiếu xuất ONT đã bị hủy do khách hàng hủy hẹn lắp đặt, thiết bị đã về kho.", "phieu-xuat", null,
            "MANAGER,WAREHOUSE", today.minusDays(2).atTime(12, 10), "truongkho");
        notice("YEU_CAU", ThongBaoService.ERROR, "Yêu cầu cấp Router bị từ chối",
            "Lý do: thiết bị dự phòng đã đủ tại tổ, không cấp thêm.", "yeu-cau", "kythuat01", null,
            today.minusDays(6).atTime(16, 25), "kythuat01");
        notice("YEU_CAU", ThongBaoService.SUCCESS, "Yêu cầu đã được duyệt",
            "Yêu cầu module quang và switch cho dự án nâng cấp trạm đã được duyệt, chờ thủ kho xuất.", "yeu-cau",
            "kythuat03", null, today.minusDays(1).atTime(14, 6));
        notice("YEU_CAU", ThongBaoService.INFO, "Cần xuất kho theo yêu cầu đã duyệt",
            "Yêu cầu của Hoàng Thị Mai (Tổ Hạ tầng mạng) đã được duyệt, vui lòng lập phiếu xuất.", "phieu-xuat", null,
            "WAREHOUSE", today.minusDays(1).atTime(14, 6));
        notice("HE_THONG", ThongBaoService.INFO, "Tài khoản kythuat04 đã bị vô hiệu hóa",
            "Nhân viên Vũ Đình Khánh nghỉ việc. Thiết bị đang giữ cần được thu hồi.", "tai-khoan", null, "ADMIN",
            today.minusDays(20).atTime(9, 0), "admin");
    }

    private void pendingRequests(LocalDate today) {
        Object[][] list = {
            {"kythuat01", "Lê Văn Hùng", "Tổ Kỹ thuật Kiến An 1", TrangThai.YC_CHO_DUYET, 0,
                new String[]{"ONT-F670L", "MESH-EW12ST"}, new int[]{6, 3}, "Lắp đặt dịch vụ cho khách hàng", "Lô lắp đặt phường Phù Liễn - 6 thuê bao"},
            {"kythuat02", "Đỗ Quốc Bảo", "Tổ Kỹ thuật Kiến An 2", TrangThai.YC_CHO_DUYET, 2,
                new String[]{"ONT-GW240", "STB-SMARTBOX"}, new int[]{8, 4}, "Lắp đặt dịch vụ cho khách hàng", "Khu nhà ở Trần Thành Ngọ, P. Kiến An - gói Home Combo"},
            {"kythuat03", "Hoàng Thị Mai", "Tổ Hạ tầng mạng", TrangThai.YC_DA_DUYET, 1,
                new String[]{"SFP-1G-LX", "SW-S5735"}, new int[]{6, 1}, "Mở rộng / nâng cấp hạ tầng mạng", null},
            {"kythuat01", "Lê Văn Hùng", "Tổ Kỹ thuật Kiến An 1", TrangThai.YC_TU_CHOI, 6,
                new String[]{"RT-ISR4331"}, new int[]{2}, "Dự phòng", null}};
        for (Object[] r : list) {
            int daysAgo = (Integer) r[4];
            LocalDate d = today.minusDays(daysAgo);
            YeuCauCapPhat y = new YeuCauCapPhat();
            y.setMaYeuCau(code("YC", d));
            y.setNguoiYeuCau((String) r[0]);
            y.setHoTenNguoiYeuCau((String) r[1]);
            y.setBoPhan((String) r[2]);
            y.setTrangThai((String) r[3]);
            y.setMucDich((String) r[7]);
            y.setKhachHang((String) r[8]);
            y.setNgayCan(today.plusDays(2));
            y.setNgayTao(d.atTime(8, 10 + rnd.nextInt(40)));
            if (TrangThai.YC_DA_DUYET.equals(r[3])) {
                y.setNguoiDuyet("Trần Minh Đức");
                y.setNgayDuyet(d.atTime(14, 5));
                y.setGhiChuDuyet("Đồng ý cấp cho dự án nâng cấp trạm");
            } else if (TrangThai.YC_TU_CHOI.equals(r[3])) {
                y.setNguoiDuyet("Trần Minh Đức");
                y.setNgayDuyet(d.atTime(16, 20));
                y.setGhiChuDuyet("Thiết bị dự phòng đã đủ tại tổ, không cấp thêm");
                y.setNgayCan(d.plusDays(3));
            }
            y = requests.save(y);
            String[] ms = (String[]) r[5];
            int[] qs = (int[]) r[6];
            for (int i = 0; i < ms.length; i++) {
                requestItems.save(new ChiTietYeuCau(y.getId(), modelByMa.get(ms[i]).getId(), qs[i]));
            }
        }
    }

    // ------------------------------------------------------------------ lo hang tu nha may / NCC (nhan hang tu dong)
    private com.vnpt.inventory.dto.Requests.AsnThung thung(String maThung, String maModel, int n) {
        ModelThietBi m = modelByMa.get(maModel);
        List<String> ss = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            ss.add(m == null ? "XX" + rand(HEX, 10) : serial(m, LocalDate.now()));
        }
        return new com.vnpt.inventory.dto.Requests.AsnThung(maThung, maModel, null, LocalDate.now().minusDays(6), ss);
    }

    /**
     * 3 lo hang de demo quy trinh nhan hang tu dong:
     *  - Lo 1 (nha may VNPT Technology): dang tren duong, quet tem thung de nhan -> tu nhap kho.
     *  - Lo 2 (NCC Dong Duong): da nhan 1 phan, co model la + serial trung -> ngoai le can xu ly.
     *  - Lo 3 (NCC Anh Duong): da nhan du, he thong tu lap phieu nhap.
     */
    private void seedLoHang() {
        NhanHangService nh = nhanHang.getIfAvailable();
        if (nh == null) {
            return;
        }
        String d = LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("yyMMdd"));
        nh.nhanAsn(new com.vnpt.inventory.dto.Requests.AsnRequest("LH" + d + "-001", "PO-VNPTT-2612-018",
            "VNPT Technology - Nhà máy Hòa Lạc (FACTORY)",
            new com.vnpt.inventory.dto.Requests.NccInfo("VNPT Technology - Nhà máy Hòa Lạc", "0105523610",
                "Khu CNC Hòa Lạc, Thạch Thất, Hà Nội", "024 3998 8888", "factory@vnpt-technology.vn"),
            LocalDate.now(), "Lô sản xuất ca sáng - giao thẳng về kho",
            List.of(thung("TH" + d + "-001-01", "ONT-GW240", 20), thung("TH" + d + "-001-02", "ONT-GW240", 20),
                thung("TH" + d + "-001-03", "MESH-EW12ST", 12))));

        com.vnpt.inventory.dto.Requests.AsnThung c1 = thung("TH" + d + "-002-01", "ONT-F670L", 10);
        List<String> dup = new ArrayList<>(c1.serials());
        devices.findAll().stream().filter(t -> TrangThai.TRONG_KHO.equals(t.getTrangThai())).findFirst()
            .ifPresent(t -> dup.set(dup.size() - 1, t.getSerialNumber()));
        nh.nhanAsn(new com.vnpt.inventory.dto.Requests.AsnRequest("LH" + d + "-002", "PO-DDT-2611-044",
            "Công ty CP Thiết bị Viễn thông Đông Dương",
            new com.vnpt.inventory.dto.Requests.NccInfo("Công ty CP Thiết bị Viễn thông Đông Dương", "0201234567", null, null, null),
            LocalDate.now().minusDays(1), "Giao theo hợp đồng khung 2026",
            List.of(new com.vnpt.inventory.dto.Requests.AsnThung(c1.maThung(), c1.maModel(), null, c1.ngaySanXuat(), dup),
                thung("TH" + d + "-002-02", "ONT-F670L", 10), thung("TH" + d + "-002-03", "ONT-F680", 6))));
        nh.quet("TH" + d + "-002-01", "QUET_TAY");
        nh.quet("TH" + d + "-002-03", "CONG_TU_DONG");

        nh.nhanAsn(new com.vnpt.inventory.dto.Requests.AsnRequest("LH" + d + "-003", "PO-ADN-2611-031",
            "Công ty CP Phân phối Thiết bị Điện - Mạng Ánh Dương",
            new com.vnpt.inventory.dto.Requests.NccInfo(null, "0108889990", null, null, null),
            LocalDate.now().minusDays(1), null,
            List.of(thung("TH" + d + "-003-01", "SFP-1G-LX", 20), thung("TH" + d + "-003-02", "SFP-1G-LX", 20))));
        nh.quet("LH" + d + "-003", "CONG_TU_DONG");
    }
}
