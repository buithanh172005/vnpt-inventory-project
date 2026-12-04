package com.vnpt.inventory.service;

import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.repository.TaiKhoanRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Tao tai khoan quan tri tu bien moi truong ADMIN_USERNAME / ADMIN_PASSWORD (neu co). */
@Component
@Order(1)
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final TaiKhoanRepository repo;
    private final PasswordEncoder encoder;
    private final String username;
    private final String password;

    public AdminBootstrap(TaiKhoanRepository repo, PasswordEncoder encoder,
                          @Value("${app.admin.username:}") String username,
                          @Value("${app.admin.password:}") String password) {
        this.repo = repo;
        this.encoder = encoder;
        this.username = username;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (username == null || username.isBlank() || password == null || password.length() < 8) {
            return;
        }
        if (!repo.existsByTenDangNhap(username.trim())) {
            TaiKhoan u = new TaiKhoan();
            u.setTenDangNhap(username.trim());
            u.setMatKhau(encoder.encode(password));
            u.setVaiTro(TaiKhoan.ADMIN);
            u.setHoTen("Quản trị hệ thống");
            u.setKichHoat(true);
            repo.save(u);
            log.info("Da tao tai khoan quan tri ban dau: {}", username);
        }
    }
}
