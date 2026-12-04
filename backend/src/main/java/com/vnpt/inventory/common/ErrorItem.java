package com.vnpt.inventory.common;

/**
 * Mot loi chi tiet. dong: so thu tu dong (bat dau tu 1) neu co, truong: ten truong du lieu.
 */
public record ErrorItem(Integer dong, String truong, String thongBao) {

    public static ErrorItem of(String thongBao) {
        return new ErrorItem(null, null, thongBao);
    }

    public static ErrorItem row(int dong, String truong, String thongBao) {
        return new ErrorItem(dong, truong, thongBao);
    }
}
