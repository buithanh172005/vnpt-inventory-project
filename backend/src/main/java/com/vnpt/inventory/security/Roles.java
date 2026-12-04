package com.vnpt.inventory.security;

/**
 * Bieu thuc phan quyen dung trong @PreAuthorize.
 *
 * | Vai tro     | Quyen chinh                                                             |
 * |-------------|-------------------------------------------------------------------------|
 * | ADMIN       | Toan quyen, quan ly tai khoan                                           |
 * | MANAGER     | Truong kho: duyet yeu cau, huy chung tu, thanh ly, danh muc, bao cao    |
 * | WAREHOUSE   | Thu kho: nhap / xuat / thu hoi / bao hanh / kiem ke                     |
 * | TECHNICIAN  | Ky thuat vien: tra cuu thiet bi, lap yeu cau cap phat                   |
 */
public final class Roles {

    private Roles() {
    }

    public static final String ADMIN = "hasRole('ADMIN')";
    public static final String QUAN_LY = "hasAnyRole('ADMIN','MANAGER')";
    public static final String KHO = "hasAnyRole('ADMIN','MANAGER','WAREHOUSE')";
    public static final String TAT_CA = "isAuthenticated()";
}
