package com.vnpt.inventory.controller;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.DoiMatKhauRequest;
import com.vnpt.inventory.dto.Requests.LoginRequest;
import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.repository.TaiKhoanRepository;
import com.vnpt.inventory.security.CurrentUser;
import com.vnpt.inventory.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final int MAX_SAI = 5;
    private static final Duration THOI_GIAN_KHOA = Duration.ofMinutes(5);

    private final TaiKhoanRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final CurrentUser currentUser;

    public AuthController(TaiKhoanRepository users, PasswordEncoder encoder, JwtService jwt, CurrentUser currentUser) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.currentUser = currentUser;
    }

    public static Map<String, Object> userDto(TaiKhoan u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("tenDangNhap", u.getTenDangNhap());
        m.put("hoTen", u.getHoTen());
        m.put("vaiTro", u.getVaiTro());
        m.put("tenVaiTro", TaiKhoan.TEN_VAI_TRO.getOrDefault(u.getVaiTro(), u.getVaiTro()));
        m.put("boPhan", u.getBoPhan());
        m.put("email", u.getEmail());
        m.put("soDienThoai", u.getSoDienThoai());
        m.put("kichHoat", u.getKichHoat());
        m.put("ngayTao", u.getNgayTao());
        m.put("lanDangNhapCuoi", u.getLanDangNhapCuoi());
        return m;
    }

    @PostMapping("/login")
    @Transactional(noRollbackFor = ApiException.class)
    public Map<String, Object> login(@RequestBody LoginRequest body) {
        String name = Texts.clean(body.username());
        if (name == null || Texts.blank(body.password())) {
            throw ApiException.badRequest("Vui lòng nhập tên đăng nhập và mật khẩu");
        }
        TaiKhoan u = users.findByTenDangNhap(name)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Sai tên đăng nhập hoặc mật khẩu"));
        LocalDateTime now = LocalDateTime.now();
        if (u.getKhoaDen() != null && u.getKhoaDen().isAfter(now)) {
            long phut = Math.max(1, Duration.between(now, u.getKhoaDen()).toMinutes() + 1);
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                "Tài khoản tạm khóa do nhập sai mật khẩu nhiều lần. Vui lòng thử lại sau " + phut + " phút.");
        }
        if (!Boolean.TRUE.equals(u.getKichHoat())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên.");
        }
        if (!encoder.matches(body.password(), u.getMatKhau())) {
            int sai = (u.getSoLanSai() == null ? 0 : u.getSoLanSai()) + 1;
            if (sai >= MAX_SAI) {
                u.setKhoaDen(now.plus(THOI_GIAN_KHOA));
                u.setSoLanSai(0);
                users.save(u);
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Nhập sai " + MAX_SAI + " lần. Tài khoản tạm khóa " + THOI_GIAN_KHOA.toMinutes() + " phút.");
            }
            u.setSoLanSai(sai);
            users.save(u);
            throw new ApiException(HttpStatus.UNAUTHORIZED,
                "Sai tên đăng nhập hoặc mật khẩu (còn " + (MAX_SAI - sai) + " lần thử)");
        }
        u.setSoLanSai(0);
        u.setKhoaDen(null);
        u.setLanDangNhapCuoi(now);
        users.save(u);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("token", jwt.generate(u.getTenDangNhap(), u.getVaiTro()));
        res.put("user", userDto(u));
        return res;
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        return userDto(currentUser.get());
    }

    @PutMapping("/doi-mat-khau")
    @Transactional
    public Map<String, Object> doiMatKhau(@RequestBody DoiMatKhauRequest body) {
        TaiKhoan u = currentUser.get();
        if (Texts.blank(body.matKhauCu()) || !encoder.matches(body.matKhauCu(), u.getMatKhau())) {
            throw ApiException.badRequest("Mật khẩu hiện tại không đúng");
        }
        TaiKhoanController.kiemTraMatKhau(body.matKhauMoi());
        if (encoder.matches(body.matKhauMoi(), u.getMatKhau())) {
            throw ApiException.badRequest("Mật khẩu mới phải khác mật khẩu hiện tại");
        }
        u.setMatKhau(encoder.encode(body.matKhauMoi()));
        users.save(u);
        return Map.of("message", "Đã đổi mật khẩu thành công");
    }
}
