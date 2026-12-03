package com.vnpt.inventory.service;
import com.vnpt.inventory.model.TaiKhoan; import com.vnpt.inventory.repository.TaiKhoanRepository;
import org.springframework.beans.factory.annotation.Value; import org.springframework.boot.CommandLineRunner; import org.springframework.context.annotation.Bean; import org.springframework.context.annotation.Configuration; import org.springframework.security.crypto.password.PasswordEncoder;
@Configuration public class AdminBootstrap {
 @Bean CommandLineRunner bootstrapAdmin(TaiKhoanRepository repo,PasswordEncoder encoder,@Value("${ADMIN_USERNAME:}") String username,@Value("${ADMIN_PASSWORD:}") String password){return args->{if(username==null||username.isBlank()||password==null||password.length()<12) {System.out.println("ADMIN bootstrap skipped: set ADMIN_USERNAME and ADMIN_PASSWORD (min 12 chars) to create the initial administrator.");return;}if(!repo.existsByTenDangNhap(username)){TaiKhoan u=new TaiKhoan();u.setTenDangNhap(username);u.setMatKhau(encoder.encode(password));u.setVaiTro("ADMIN");u.setKichHoat(true);repo.save(u);System.out.println("Initial ADMIN account created.");}};}
}
