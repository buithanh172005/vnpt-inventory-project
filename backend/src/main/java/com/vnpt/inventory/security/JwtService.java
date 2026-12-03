package com.vnpt.inventory.security;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
@Service
public class JwtService {
 @Value("${JWT_SECRET}") private String secret;
 @Value("${JWT_EXPIRATION_MS:86400000}") private long expiration;
 private SecretKey key(){ byte[] raw=secret.getBytes(StandardCharsets.UTF_8); if(raw.length<32) throw new IllegalStateException("JWT_SECRET phải có ít nhất 32 ký tự"); return Keys.hmacShaKeyFor(raw); }
 public String generate(String username,String role){ long now=System.currentTimeMillis(); return Jwts.builder().subject(username).claim("role",role).issuedAt(new Date(now)).expiration(new Date(now+expiration)).signWith(key()).compact(); }
 public String username(String token){ return Jwts.parser().verifyWith(key()).build().parseSignedClaims(token).getPayload().getSubject(); }
 public boolean valid(String token){ try{return username(token)!=null;}catch(Exception e){return false;} }
}
