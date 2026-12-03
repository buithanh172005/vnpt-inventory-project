package com.vnpt.inventory.security;
import com.vnpt.inventory.repository.TaiKhoanRepository;
import jakarta.servlet.*; import jakarta.servlet.http.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component; import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException; import java.util.List;
@Component
public class JwtAuthFilter extends OncePerRequestFilter {
 private final JwtService jwt; private final TaiKhoanRepository users;
 public JwtAuthFilter(JwtService jwt,TaiKhoanRepository users){this.jwt=jwt;this.users=users;}
 @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)throws ServletException,IOException{
  String h=req.getHeader("Authorization");
  if(h!=null&&h.startsWith("Bearer ")){String token=h.substring(7); if(jwt.valid(token)){String username=jwt.username(token); users.findByTenDangNhap(username).filter(u->Boolean.TRUE.equals(u.getKichHoat())).ifPresent(u->{var auth=new UsernamePasswordAuthenticationToken(u.getTenDangNhap(),null,List.of(new SimpleGrantedAuthority("ROLE_"+u.getVaiTro()))); SecurityContextHolder.getContext().setAuthentication(auth);});}}
  chain.doFilter(req,res);
 }
}
