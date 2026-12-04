package com.vnpt.inventory.security;

import com.vnpt.inventory.repository.TaiKhoanRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Doc token Bearer, nap lai tai khoan tu CSDL moi request de: tai khoan bi khoa / doi vai tro
 * co hieu luc ngay lap tuc ma khong can doi token het han.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwt;
    private final TaiKhoanRepository users;

    public JwtAuthFilter(JwtService jwt, TaiKhoanRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
        throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String username = jwt.validUsername(header.substring(7));
            if (username != null) {
                users.findByTenDangNhap(username)
                    .filter(u -> Boolean.TRUE.equals(u.getKichHoat()))
                    .ifPresent(u -> {
                        // Luu tai khoan vao request de cac lop sau khong phai truy van CSDL lai
                        req.setAttribute(CurrentUser.REQUEST_ATTR, u);
                        var auth = new UsernamePasswordAuthenticationToken(u.getTenDangNhap(), null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + u.getVaiTro())));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    });
            }
        }
        chain.doFilter(req, res);
    }
}
