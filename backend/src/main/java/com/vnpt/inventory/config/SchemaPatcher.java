package com.vnpt.inventory.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Nang cap cau truc CSDL cu (phien ban truoc) cho tuong thich: Hibernate "update" chi them cot moi,
 * khong mo rong do dai cot da co. Cac lenh deu an toan, chay lai nhieu lan khong anh huong du lieu.
 */
@Component
@Order(0)
public class SchemaPatcher implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SchemaPatcher.class);

    private static final String[] SQL = {
        "ALTER TABLE lich_su_giao_dich ALTER COLUMN ghi_chu TYPE varchar(1000)",
        "ALTER TABLE phieu_nhap ALTER COLUMN ghi_chu TYPE varchar(1000)",
        "ALTER TABLE phieu_xuat ALTER COLUMN ghi_chu TYPE varchar(1000)",
        "ALTER TABLE phieu_thu_hoi ALTER COLUMN ghi_chu TYPE varchar(1000)",
        "UPDATE phieu_nhap SET trang_thai = 'HOAN_THANH' WHERE trang_thai IS NULL",
        "UPDATE phieu_xuat SET trang_thai = 'HOAN_THANH' WHERE trang_thai IS NULL",
        "UPDATE thiet_bi SET don_vi_su_dung = substring(nguoi_dang_giu from '\\(([^)]*)\\)$') "
            + "WHERE trang_thai = 'DA_CAP_PHAT' AND don_vi_su_dung IS NULL AND nguoi_dang_giu LIKE '%(%)'",
        // CSDL tu phien ban cu con khoa ngoai RESTRICT tro vao thiet_bi (vd: fk_ctpn_thiet_bi) -> chan nghiep vu
        // huy phieu nhap (go thiet bi khoi he thong, giu chung tu). Mo hinh hien tai lien ket bang id, khong dung khoa ngoai.
        "DO $$ DECLARE r record; BEGIN "
            + "FOR r IN SELECT conrelid::regclass AS tbl, conname FROM pg_constraint "
            + "WHERE contype = 'f' AND confrelid = 'thiet_bi'::regclass LOOP "
            + "EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tbl, r.conname); "
            + "END LOOP; END $$"
    };

    private final JdbcTemplate jdbc;

    public SchemaPatcher(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (String sql : SQL) {
            try {
                jdbc.execute(sql);
            } catch (Exception e) {
                log.warn("Bo qua nang cap CSDL: {}", e.getMessage());
            }
        }
    }
}
