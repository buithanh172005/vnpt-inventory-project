package com.vnpt.inventory.config;
import jakarta.servlet.DispatcherType;
import com.vnpt.inventory.security.JwtAuthFilter;
import org.springframework.context.annotation.*; import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity; import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder; import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain; import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.*; import java.util.List;
@Configuration @EnableMethodSecurity
public class SecurityConfig {
 @Bean PasswordEncoder passwordEncoder(){return new BCryptPasswordEncoder();}
 @Bean CorsConfigurationSource corsConfigurationSource(){CorsConfiguration c=new CorsConfiguration();c.setAllowedOriginPatterns(List.of("*"));c.setAllowedMethods(List.of("GET","POST","PUT","PATCH","DELETE","OPTIONS"));c.setAllowedHeaders(List.of("*"));c.setExposedHeaders(List.of("Authorization"));UrlBasedCorsConfigurationSource s=new UrlBasedCorsConfigurationSource();s.registerCorsConfiguration("/**",c);return s;}
 @Bean SecurityFilterChain filterChain(HttpSecurity http,JwtAuthFilter jwt)throws Exception{
  http.csrf(csrf->csrf.disable()).cors(cors->{}).sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
   .authorizeHttpRequests(a->a
    
    .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll().requestMatchers("/api/auth/login","/actuator/health").permitAll()
    .requestMatchers("/api/admin/**").hasRole("ADMIN")
    .requestMatchers(HttpMethod.GET,"/api/**").hasAnyRole("ADMIN","WAREHOUSE","TECHNICIAN")
    .requestMatchers(HttpMethod.POST,"/api/nha-cung-cap","/api/nha-cung-cap/**").hasRole("ADMIN")
    .requestMatchers(HttpMethod.PUT,"/api/nha-cung-cap","/api/nha-cung-cap/**").hasRole("ADMIN")
    .requestMatchers(HttpMethod.POST,"/api/phieu-nhap","/api/phieu-nhap/**","/api/phieu-xuat","/api/phieu-xuat/**","/api/phieu-thu-hoi","/api/phieu-thu-hoi/**","/api/thiet-bi","/api/thiet-bi/**").hasAnyRole("ADMIN","WAREHOUSE")
    .requestMatchers(HttpMethod.PUT,"/api/thiet-bi/*/trang-thai").denyAll()
    .requestMatchers(HttpMethod.PUT,"/api/**").hasAnyRole("ADMIN","WAREHOUSE")
    .requestMatchers(HttpMethod.DELETE,"/api/**").hasRole("ADMIN")
    .anyRequest().authenticated())
   .addFilterBefore(jwt,UsernamePasswordAuthenticationFilter.class);
  return http.build();
 }
}



