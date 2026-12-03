package com.vnpt.inventory.controller;
import com.vnpt.inventory.model.TaiKhoan; import com.vnpt.inventory.repository.TaiKhoanRepository; import com.vnpt.inventory.security.JwtService;
import org.springframework.http.HttpStatus; import org.springframework.security.crypto.password.PasswordEncoder; import org.springframework.web.bind.annotation.*; import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
@RestController @RequestMapping("/api/auth")
public class AuthController {
 private final TaiKhoanRepository users; private final PasswordEncoder encoder; private final JwtService jwt;
 public AuthController(TaiKhoanRepository u,PasswordEncoder e,JwtService j){users=u;encoder=e;jwt=j;}
 @PostMapping("/login") public Map<String,Object> login(@RequestBody Map<String,String> body){String name=body.get("username"),pass=body.get("password");TaiKhoan u=users.findByTenDangNhap(name==null?"":name).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sai tài khoản hoặc mật khẩu"));if(!Boolean.TRUE.equals(u.getKichHoat())||pass==null||!encoder.matches(pass,u.getMatKhau()))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sai tài khoản hoặc mật khẩu");return Map.of("token",jwt.generate(u.getTenDangNhap(),u.getVaiTro()),"user",Map.of("id",u.getId(),"tenDangNhap",u.getTenDangNhap(),"vaiTro",u.getVaiTro()));}
 @GetMapping("/me") public Map<String,Object> me(org.springframework.security.core.Authentication a){TaiKhoan u=users.findByTenDangNhap(a.getName()).orElseThrow();return Map.of("id",u.getId(),"tenDangNhap",u.getTenDangNhap(),"vaiTro",u.getVaiTro());}
}
