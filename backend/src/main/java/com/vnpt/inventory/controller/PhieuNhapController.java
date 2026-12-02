package com.vnpt.inventory.controller;

import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/phieu-nhap")
@CrossOrigin(origins = "*")
public class PhieuNhapController {
    @Autowired private PhieuNhapRepository phieuNhapRepo;
    @Autowired private ChiTietPhieuNhapRepository chiTietRepo;
    @Autowired private ThietBiRepository thietBiRepo;
    @Autowired private LichSuGiaoDichRepository historyRepo;

    @GetMapping
    public List<PhieuNhap> getAll() {
        return phieuNhapRepo.findAll();
    }

    @Transactional
    @PostMapping
    public PhieuNhap create(@RequestBody PhieuNhap input) {
        if (input.getMaPhieu() == null || input.getMaPhieu().isBlank()
            || input.getNgayNhap() == null || input.getNhaCungCapId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Vui lòng nhập mã phiếu, ngày nhập và nhà cung cấp");
        }

        List<Long> ids = input.getDanhSachThietBiId();
        if (ids == null || ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Phiếu nhập phải chọn ít nhất một thiết bị");
        }

        if (new HashSet<>(ids).size() != ids.size() || ids.contains(null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Danh sách thiết bị bị trùng hoặc không hợp lệ");
        }

        List<ThietBi> devices = thietBiRepo.findAllById(ids);
        if (devices.size() != ids.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Có thiết bị không tồn tại");
        }

        for (ThietBi tb : devices) {
            if (!"TRONG_KHO".equals(tb.getTrangThai())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Thiết bị Serial " + tb.getSerialNumber() + " không ở trạng thái trong kho");
            }
        }

        input.setMaPhieu(input.getMaPhieu().trim());
        input.setNgayTao(LocalDateTime.now());
        PhieuNhap saved = phieuNhapRepo.save(input);

        for (ThietBi tb : devices) {
            ChiTietPhieuNhap detail = new ChiTietPhieuNhap();
            detail.setPhieuNhapId(saved.getId());
            detail.setThietBiId(tb.getId());
            chiTietRepo.save(detail);

            tb.setNhaCungCapId(saved.getNhaCungCapId());
            thietBiRepo.save(tb);

            LichSuGiaoDich history = new LichSuGiaoDich();
            history.setThietBiId(tb.getId());
            history.setLoaiGiaoDich("NHAP_KHO");
            history.setNguoiThucHien(saved.getNguoiTao() == null ? "Thủ kho" : saved.getNguoiTao());
            history.setGhiChu("Ghi nhận phiếu nhập " + saved.getMaPhieu());
            history.setThoiGian(LocalDateTime.now());
            historyRepo.save(history);
        }

        return saved;
    }
}