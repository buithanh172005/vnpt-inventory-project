package com.vnpt.inventory.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Railway (va nhieu nen tang khac) cap chuoi ket noi dang
 * postgresql://user:password@host:port/database qua bien DATABASE_URL.
 * Spring can dang jdbc:postgresql://host:port/database nen lop nay chuyen doi tu dong.
 * Neu da dat SPRING_DATASOURCE_URL thi giu nguyen, khong ghi de.
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment env, SpringApplication application) {
        String explicit = env.getProperty("SPRING_DATASOURCE_URL");
        String databaseUrl = env.getProperty("DATABASE_URL");
        if ((explicit != null && !explicit.isBlank()) || databaseUrl == null || databaseUrl.isBlank()) {
            return;
        }
        try {
            URI uri = URI.create(databaseUrl.trim());
            String scheme = uri.getScheme();
            if (scheme == null || !(scheme.equals("postgres") || scheme.equals("postgresql"))) {
                return;
            }
            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String jdbc = "jdbc:postgresql://" + uri.getHost() + ":" + port + uri.getPath();
            if (uri.getQuery() != null && !uri.getQuery().isBlank()) {
                jdbc += "?" + uri.getQuery();
            }
            Map<String, Object> props = new HashMap<>();
            props.put("spring.datasource.url", jdbc);
            String userInfo = uri.getRawUserInfo();
            if (userInfo != null) {
                int idx = userInfo.indexOf(':');
                String user = idx >= 0 ? userInfo.substring(0, idx) : userInfo;
                props.put("spring.datasource.username", URLDecoder.decode(user, StandardCharsets.UTF_8));
                if (idx >= 0) {
                    props.put("spring.datasource.password",
                        URLDecoder.decode(userInfo.substring(idx + 1), StandardCharsets.UTF_8));
                }
            }
            env.getPropertySources().addFirst(new MapPropertySource("databaseUrl", props));
        } catch (IllegalArgumentException ex) {
            System.err.println("[VNPT] DATABASE_URL khong hop le, bo qua: " + ex.getMessage());
        }
    }

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE;
    }
}
