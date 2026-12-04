package com.vnpt.inventory.service;

import com.vnpt.inventory.model.ModelThietBi;
import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.model.TrangThai;
import com.vnpt.inventory.repository.ModelThietBiRepository;
import com.vnpt.inventory.repository.ThietBiRepository;
import com.vnpt.inventory.repository.YeuCauCapPhatRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Tien trinh canh bao tu dong (khong can nhan vien theo doi bang tay).
 * Chay luc khoi dong va moi sang 7h (cau hinh ALERT_CRON). Moi loai canh bao chi tao 1 lan / ngay.
 */
@Component
public class CanhBaoScheduler {

    private static final Logger log = LoggerFactory.getLogger(CanhBaoScheduler.class);

    private final ThietBiRepository devices;
    private final ModelThietBiRepository models;
    private final YeuCauCapPhatRepository requests;
    private final ThongBaoService thongBao;

    public CanhBaoScheduler(ThietBiRepository devices, ModelThietBiRepository models,
                            YeuCauCapPhatRepository requests, ThongBaoService thongBao) {
        this.devices = devices;
        this.models = models;
        this.requests = requests;
        this.thongBao = thongBao;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        try {
            quet();
        } catch (Exception e) {
            log.warn("Khong the quet canh bao luc khoi dong: {}", e.getMessage());
        }
    }

    @Scheduled(cron = "${app.alert-cron:0 0 7 * * *}", zone = "Asia/Ho_Chi_Minh")
    public void hangNgay() {
        quet();
    }

    @Transactional
    public void quet() {
        LocalDate today = LocalDate.now();
        String ngay = today.toString();
        int tao = 0;

        long sapHet = devices.countBaoHanhTrongKhoang(today, today.plusDays(30));
        if (sapHet > 0 && thongBao.guiTuDong("BAO_HANH-" + ngay, "BAO_HANH", ThongBaoService.WARNING,
            sapHet + " thiết bị sắp hết bảo hành trong 30 ngày",
            "Rà soát và gửi bảo hành các thiết bị lỗi trước khi hết hạn để tránh phát sinh chi phí sửa chữa.",
            "bao-cao", TaiKhoan.MANAGER, TaiKhoan.WAREHOUSE, TaiKhoan.ADMIN)) {
            tao++;
        }

        Map<Long, Long> ton = new HashMap<>();
        devices.countByModelWithTrangThai(TrangThai.TRONG_KHO)
            .forEach(r -> ton.put((Long) r[0], ((Number) r[1]).longValue()));
        List<String> thieu = new ArrayList<>();
        for (ModelThietBi m : models.findAll()) {
            int min = m.getTonToiThieu() == null ? 0 : m.getTonToiThieu();
            long t = ton.getOrDefault(m.getId(), 0L);
            if (!Boolean.FALSE.equals(m.getKichHoat()) && min > 0 && t < min) {
                thieu.add(m.getTenModel() + " (còn " + t + "/" + min + ")");
            }
        }
        if (!thieu.isEmpty() && thongBao.guiTuDong("TON_KHO-" + ngay, "TON_KHO", ThongBaoService.ERROR,
            thieu.size() + " model dưới mức tồn tối thiểu",
            "Cần lập kế hoạch mua bổ sung: " + String.join("; ", thieu.subList(0, Math.min(6, thieu.size())))
                + (thieu.size() > 6 ? "; ..." : ""),
            "bao-cao", TaiKhoan.MANAGER, TaiKhoan.WAREHOUSE, TaiKhoan.ADMIN)) {
            tao++;
        }

        long hong = devices.countByTrangThai(TrangThai.HONG);
        if (hong > 0 && thongBao.guiTuDong("HONG-" + ngay, "THIET_BI_HONG", ThongBaoService.WARNING,
            hong + " thiết bị hỏng đang chờ xử lý",
            "Lập phiếu gửi bảo hành (nếu còn hạn) hoặc đề xuất thanh lý để giải phóng kho.",
            "xu-ly", TaiKhoan.MANAGER, TaiKhoan.WAREHOUSE)) {
            tao++;
        }

        long choDuyet = requests.countByTrangThaiAndNgayTaoBefore(TrangThai.YC_CHO_DUYET, LocalDateTime.now().minusHours(24));
        if (choDuyet > 0 && thongBao.guiTuDong("YC_TON-" + ngay, "YEU_CAU", ThongBaoService.WARNING,
            choDuyet + " yêu cầu cấp phát chờ duyệt quá 24 giờ",
            "Vui lòng xem xét để không làm chậm tiến độ lắp đặt cho khách hàng.",
            "yeu-cau", TaiKhoan.MANAGER)) {
            tao++;
        }
        log.info("Quet canh bao {}: tao {} thong bao", ngay, tao);
    }
}
