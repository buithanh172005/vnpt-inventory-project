package com.vnpt.inventory.security;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.repository.TaiKhoanRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

/**
 * Lay nguoi dung dang dang nhap tu token (khong tin du lieu "nguoiTao" do giao dien gui len).
 */
@Component
public class CurrentUser {

    public static final String REQUEST_ATTR = "vnpt.currentUser";

    private final TaiKhoanRepository users;

    public CurrentUser(TaiKhoanRepository users) {
        this.users = users;
    }

    public String username() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getName() == null || "anonymousUser".equals(auth.getName())) {
            return null;
        }
        return auth.getName();
    }

    /** Tai khoan da nap san trong request (bo loc JWT), tranh truy van CSDL lap lai. */
    private TaiKhoan cached(String name) {
        RequestAttributes ra = RequestContextHolder.getRequestAttributes();
        if (ra != null && ra.getAttribute(REQUEST_ATTR, RequestAttributes.SCOPE_REQUEST) instanceof TaiKhoan u
            && u.getTenDangNhap().equals(name)) {
            return u;
        }
        return null;
    }

    public TaiKhoan get() {
        String name = username();
        TaiKhoan c = name == null ? null : cached(name);
        if (c != null) {
            return c;
        }
        if (name == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ");
        }
        return users.findByTenDangNhap(name)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không hợp lệ"));
    }

    /** Chuoi ghi vao nhat ky: "Ho Ten (username)". Tien trinh he thong tra ve "Hệ thống". */
    public String display() {
        String name = username();
        if (name == null) {
            return "Hệ thống";
        }
        TaiKhoan c = cached(name);
        if (c != null) {
            return c.getHoTen() == null || c.getHoTen().isBlank() ? c.getTenDangNhap()
                : c.getHoTen() + " (" + c.getTenDangNhap() + ")";
        }
        return users.findByTenDangNhap(name)
            .map(u -> u.getHoTen() == null || u.getHoTen().isBlank() ? u.getTenDangNhap()
                : u.getHoTen() + " (" + u.getTenDangNhap() + ")")
            .orElse(name);
    }

    public boolean hasRole(String... roles) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            return false;
        }
        for (String r : roles) {
            for (var a : auth.getAuthorities()) {
                if (("ROLE_" + r).equals(a.getAuthority())) {
                    return true;
                }
            }
        }
        return false;
    }
}
