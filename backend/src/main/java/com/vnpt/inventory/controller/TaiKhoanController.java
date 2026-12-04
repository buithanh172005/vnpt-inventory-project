package com.vnpt.inventory.controller;

import com.vnpt.inventory.common.ApiException;
import com.vnpt.inventory.common.Texts;
import com.vnpt.inventory.dto.Requests.TaiKhoanRequest;
import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.repository.TaiKhoanRepository;
import com.vnpt.inventory.security.CurrentUser;
import com.vnpt.inventory.security.Roles;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize(Roles.ADMIN)
public class TaiKhoanController {

    private final TaiKhoanRepository repo;
    private final PasswordEncoder encoder;
    private final CurrentUser currentUser;

    public TaiKhoanController(TaiKhoanRepository repo, PasswordEncoder encoder, CurrentUser currentUser) {
        this.repo = repo;
        this.encoder = encoder;
        this.currentUser = currentUser;
    }

    /** Mat khau toi thieu 8 ky tu, co ca chu va so. */
    public static void kiemTraMatKhau(String p) {
        if (p == null || p.length() < 8 || !p.matches(".*[A-Za-z].*") || !p.matches(".*\\d.*")) {
            throw ApiException.badRequest("Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số");
        }
    }

    private static void kiemTraVaiTro(String r) {
        if (r == null || !TaiKhoan.VAI_TRO.contains(r)) {
            throw ApiException.badRequest("Vai trò không hợp lệ");
        }
    }

    @GetMapping
    public List<Map<String, Object>> all() {
        return repo.findAll(Sort.by("id")).stream().map(AuthController::userDto).toList();
    }

    @PostMapping
    @Transactional
    public Map<String, Object> create(@RequestBody TaiKhoanRequest b) {
        String name = Texts.clean(b.tenDangNhap());
        if (name == null || !name.matches("[A-Za-z0-9._-]{3,40}")) {
            throw ApiException.badRequest("Tên đăng nhập 3-40 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới");
        }
        if (Texts.blank(b.hoTen())) {
            throw ApiException.badRequest("Vui lòng nhập họ tên");
        }
        kiemTraMatKhau(b.matKhau());
        kiemTraVaiTro(b.vaiTro());
        if (repo.existsByTenDangNhap(name)) {
            throw ApiException.conflict("Tên đăng nhập \"" + name + "\" đã tồn tại");
        }
        TaiKhoan u = new TaiKhoan();
        u.setTenDangNhap(name);
        u.setMatKhau(encoder.encode(b.matKhau()));
        u.setVaiTro(b.vaiTro());
        u.setHoTen(b.hoTen().trim());
        u.setEmail(Texts.clean(b.email()));
        u.setSoDienThoai(Texts.clean(b.soDienThoai()));
        u.setBoPhan(Texts.clean(b.boPhan()));
        u.setKichHoat(true);
        u.setNgayTao(LocalDateTime.now());
        return AuthController.userDto(repo.save(u));
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String, Object> update(@PathVariable Long id, @RequestBody TaiKhoanRequest b) {
        TaiKhoan u = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        boolean laToi = u.getTenDangNhap().equals(currentUser.username());
        if (b.vaiTro() != null && !b.vaiTro().equals(u.getVaiTro())) {
            kiemTraVaiTro(b.vaiTro());
            if (laToi) {
                throw ApiException.badRequest("Không thể tự thay đổi vai trò của chính mình");
            }
            if (TaiKhoan.ADMIN.equals(u.getVaiTro()) && repo.countByVaiTroAndKichHoatTrue(TaiKhoan.ADMIN) <= 1) {
                throw ApiException.badRequest("Hệ thống phải còn ít nhất một quản trị viên đang hoạt động");
            }
            u.setVaiTro(b.vaiTro());
        }
        if (b.kichHoat() != null && !b.kichHoat().equals(u.getKichHoat())) {
            if (laToi && !b.kichHoat()) {
                throw ApiException.badRequest("Không thể tự vô hiệu hóa tài khoản đang đăng nhập");
            }
            if (!b.kichHoat() && TaiKhoan.ADMIN.equals(u.getVaiTro())
                && repo.countByVaiTroAndKichHoatTrue(TaiKhoan.ADMIN) <= 1) {
                throw ApiException.badRequest("Hệ thống phải còn ít nhất một quản trị viên đang hoạt động");
            }
            u.setKichHoat(b.kichHoat());
            if (b.kichHoat()) {
                u.setKhoaDen(null);
                u.setSoLanSai(0);
            }
        }
        if (b.hoTen() != null) {
            if (b.hoTen().isBlank()) {
                throw ApiException.badRequest("Họ tên không được để trống");
            }
            u.setHoTen(b.hoTen().trim());
        }
        if (b.email() != null) {
            u.setEmail(Texts.clean(b.email()));
        }
        if (b.soDienThoai() != null) {
            u.setSoDienThoai(Texts.clean(b.soDienThoai()));
        }
        if (b.boPhan() != null) {
            u.setBoPhan(Texts.clean(b.boPhan()));
        }
        if (!Texts.blank(b.matKhau())) {
            kiemTraMatKhau(b.matKhau());
            u.setMatKhau(encoder.encode(b.matKhau()));
            u.setKhoaDen(null);
            u.setSoLanSai(0);
        }
        return AuthController.userDto(repo.save(u));
    }
}
