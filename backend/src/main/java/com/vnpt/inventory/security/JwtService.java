package com.vnpt.inventory.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Date;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(@Value("${app.jwt.secret:}") String secret,
                      @Value("${app.jwt.expiration-ms:43200000}") long expirationMs) {
        byte[] raw;
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            raw = new byte[64];
            new SecureRandom().nextBytes(raw);
            log.warn("JWT_SECRET chua duoc dat (hoac ngan hon 32 ky tu). He thong dung khoa ngau nhien - "
                + "nguoi dung se phai dang nhap lai moi khi khoi dong lai may chu.");
        } else {
            raw = secret.getBytes(StandardCharsets.UTF_8);
        }
        this.key = Keys.hmacShaKeyFor(raw);
        this.expirationMs = expirationMs;
    }

    public String generate(String username, String role) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
            .subject(username)
            .claim("role", role)
            .issuedAt(new Date(now))
            .expiration(new Date(now + expirationMs))
            .signWith(key)
            .compact();
    }

    /** Tra ve ten dang nhap neu token hop le, nguoc lai null. */
    public String validUsername(String token) {
        try {
            Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            return claims.getSubject();
        } catch (Exception e) {
            return null;
        }
    }
}
