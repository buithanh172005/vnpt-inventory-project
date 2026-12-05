package com.vnpt.inventory.service;

import com.vnpt.inventory.model.ThietBi;
import com.vnpt.inventory.repository.ThietBiRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/** Bo sung tu khoa tim kiem (khong dau) cho thiet bi co san tu phien ban truoc. Chay moi lan khoi dong, chi xu ly ban ghi thieu. */
@Component
@Order(3)
public class TuKhoaBackfill implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(TuKhoaBackfill.class);
    private final ThietBiRepository devices;

    public TuKhoaBackfill(ThietBiRepository devices) {
        this.devices = devices;
    }

    @Override
    public void run(ApplicationArguments args) {
        int total = 0;
        for (int round = 0; round < 200; round++) {
            List<ThietBi> list = devices.findTop500ByTuKhoaIsNull();
            if (list.isEmpty()) {
                break;
            }
            list.forEach(ThietBi::capNhatTuKhoa);
            devices.saveAll(list);
            total += list.size();
        }
        if (total > 0) {
            log.info("Da tao tu khoa tim kiem cho {} thiet bi", total);
        }
    }
}
