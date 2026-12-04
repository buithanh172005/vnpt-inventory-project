package com.vnpt.inventory.service;

import com.vnpt.inventory.model.LichSuGiaoDich;
import com.vnpt.inventory.model.ThietBi;
import com.vnpt.inventory.repository.LichSuGiaoDichRepository;
import com.vnpt.inventory.repository.ThietBiRepository;
import com.vnpt.inventory.security.CurrentUser;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Diem duy nhat thay doi trang thai thiet bi: moi thay doi deu tu dong ghi nhat ky
 * (tu trang thai -> den trang thai, so chung tu, nguoi thuc hien, thoi gian).
 */
@Service
public class KhoService {

    private final ThietBiRepository devices;
    private final LichSuGiaoDichRepository history;
    private final CurrentUser currentUser;

    public KhoService(ThietBiRepository devices, LichSuGiaoDichRepository history, CurrentUser currentUser) {
        this.devices = devices;
        this.history = history;
        this.currentUser = currentUser;
    }

    /** Chuyen trang thai + ghi nhat ky. Goi trong giao dich cua nghiep vu. */
    public void chuyenTrangThai(ThietBi tb, String denTrangThai, String loaiGiaoDich, String maPhieu, String ghiChu) {
        String tu = tb.getTrangThai();
        tb.setTrangThai(denTrangThai);
        devices.save(tb);
        ghiNhatKy(tb, loaiGiaoDich, tu, denTrangThai, maPhieu, ghiChu, currentUser.display(), LocalDateTime.now());
    }

    public LichSuGiaoDich ghiNhatKy(ThietBi tb, String loai, String tu, String den, String maPhieu,
                                    String ghiChu, String nguoi, LocalDateTime thoiGian) {
        LichSuGiaoDich l = new LichSuGiaoDich();
        l.setThietBiId(tb.getId());
        l.setSerialNumber(tb.getSerialNumber());
        l.setLoaiGiaoDich(loai);
        l.setTuTrangThai(tu);
        l.setDenTrangThai(den);
        l.setMaPhieu(maPhieu);
        l.setGhiChu(ghiChu != null && ghiChu.length() > 1000 ? ghiChu.substring(0, 1000) : ghiChu);
        l.setNguoiThucHien(nguoi);
        l.setThoiGian(thoiGian);
        return history.save(l);
    }

    public String nguoiThucHien() {
        return currentUser.display();
    }
}
