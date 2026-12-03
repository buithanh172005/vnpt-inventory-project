package com.vnpt.inventory.controller;
import com.vnpt.inventory.model.TaiKhoan; import com.vnpt.inventory.repository.TaiKhoanRepository;
import org.springframework.http.HttpStatus; import org.springframework.security.crypto.password.PasswordEncoder; import org.springframework.web.bind.annotation.*; import org.springframework.web.server.ResponseStatusException; import java.util.*;
@RestController @RequestMapping("/api/admin/users")
public class QuanLyTaiKhoanController {
 private final TaiKhoanRepository repo; private final PasswordEncoder encoder;
 public QuanLyTaiKhoanController(TaiKhoanRepository r,PasswordEncoder e){repo=r;encoder=e;}
 private Map<String,Object> dto(TaiKhoan u){return Map.of("id",u.getId(),"tenDangNhap",u.getTenDangNhap(),"vaiTro",u.getVaiTro(),"kichHoat",u.getKichHoat(),"ngayTao",u.getNgayTao());}
 @GetMapping public List<Map<String,Object>> all(){return repo.findAll().stream().map(this::dto).toList();}
 @PostMapping public Map<String,Object> create(@RequestBody Map<String,String> b){String n=b.get("tenDangNhap"),p=b.get("matKhau"),r=b.get("vaiTro");if(n==null||n.isBlank()||p==null||p.length()<12||!Set.of("ADMIN","WAREHOUSE","TECHNICIAN").contains(r))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Tên đăng nhập, mật khẩu tối thiểu 12 ký tự và vai trò hợp lệ là bắt buộc");if(repo.existsByTenDangNhap(n.trim()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Tên đăng nhập đã tồn tại");TaiKhoan u=new TaiKhoan();u.setTenDangNhap(n.trim());u.setMatKhau(encoder.encode(p));u.setVaiTro(r);u.setKichHoat(true);return dto(repo.save(u));}
 @PutMapping("/{id}") public Map<String,Object> update(@PathVariable Long id,@RequestBody Map<String,Object>b){TaiKhoan u=repo.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));String role=(String)b.get("vaiTro");if(role!=null){if(!Set.of("ADMIN","WAREHOUSE","TECHNICIAN").contains(role))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Vai trò không hợp lệ");u.setVaiTro(role);}if(b.containsKey("kichHoat"))u.setKichHoat(Boolean.TRUE.equals(b.get("kichHoat")));String p=(String)b.get("matKhau");if(p!=null&&!p.isBlank()){if(p.length()<12)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Mật khẩu tối thiểu 12 ký tự");u.setMatKhau(encoder.encode(p));}return dto(repo.save(u));}
}
