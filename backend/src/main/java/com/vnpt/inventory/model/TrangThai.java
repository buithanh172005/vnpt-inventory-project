package com.vnpt.inventory.model;

import java.util.List;
import java.util.Map;

/**
 * Vong doi thiet bi va loai giao dich. Dung chuoi de tuong thich du lieu cu trong CSDL.
 *
 *   NHAP KHO ──► TRONG_KHO ──xuat──► DA_CAP_PHAT ──thu hoi (tot)──► TRONG_KHO
 *                    │                     └──thu hoi (hong)──► HONG
 *                    └──bao hong──► HONG ──gui bao hanh──► DANG_BAO_HANH ──nhan ve──► TRONG_KHO / HONG
 *                                     └──thanh ly──► DA_THANH_LY
 */
public final class TrangThai {

    private TrangThai() {
    }

    // Trang thai thiet bi
    public static final String TRONG_KHO = "TRONG_KHO";
    public static final String DA_CAP_PHAT = "DA_CAP_PHAT";
    public static final String HONG = "HONG";
    public static final String DANG_BAO_HANH = "DANG_BAO_HANH";
    public static final String DA_THANH_LY = "DA_THANH_LY";
    public static final String DA_HUY = "DA_HUY";

    public static final List<String> THIET_BI = List.of(TRONG_KHO, DA_CAP_PHAT, HONG, DANG_BAO_HANH, DA_THANH_LY);

    public static final Map<String, String> TEN = Map.of(
        TRONG_KHO, "Trong kho",
        DA_CAP_PHAT, "Đã cấp phát",
        HONG, "Hỏng - chờ xử lý",
        DANG_BAO_HANH, "Đang bảo hành",
        DA_THANH_LY, "Đã thanh lý",
        DA_HUY, "Đã hủy");

    // Loai giao dich (lich su)
    public static final String GD_NHAP = "NHAP_KHO";
    public static final String GD_XUAT = "XUAT_KHO";
    public static final String GD_THU_HOI = "THU_HOI";
    public static final String GD_BAO_HONG = "BAO_HONG";
    public static final String GD_GUI_BH = "GUI_BAO_HANH";
    public static final String GD_NHAN_BH = "NHAN_BAO_HANH";
    public static final String GD_THANH_LY = "THANH_LY";
    public static final String GD_CAP_NHAT = "CAP_NHAT";
    public static final String GD_HUY_PHIEU = "HUY_PHIEU";
    public static final String GD_KIEM_KE = "KIEM_KE";

    // Trang thai chung tu
    public static final String PHIEU_HOAN_THANH = "HOAN_THANH";
    public static final String PHIEU_DA_HUY = "DA_HUY";

    // Trang thai yeu cau cap phat
    public static final String YC_CHO_DUYET = "CHO_DUYET";
    public static final String YC_DA_DUYET = "DA_DUYET";
    public static final String YC_TU_CHOI = "TU_CHOI";
    public static final String YC_DA_XUAT = "DA_XUAT";
    public static final String YC_DA_HUY = "DA_HUY";

    public static String ten(String code) {
        return code == null ? "" : TEN.getOrDefault(code, code);
    }

    /** Trang thai suy ra tu loai giao dich voi du lieu cu khong luu denTrangThai. */
    public static String suyRa(String loaiGiaoDich) {
        if (loaiGiaoDich == null) {
            return null;
        }
        return switch (loaiGiaoDich) {
            case GD_NHAP, GD_THU_HOI -> TRONG_KHO;
            case GD_XUAT -> DA_CAP_PHAT;
            case GD_BAO_HONG -> HONG;
            case GD_GUI_BH -> DANG_BAO_HANH;
            case GD_THANH_LY -> DA_THANH_LY;
            default -> null;
        };
    }
}
