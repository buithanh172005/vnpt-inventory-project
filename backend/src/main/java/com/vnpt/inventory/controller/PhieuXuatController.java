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
@RequestMapping("/api/phieu-xuat")
@CrossOrigin(origins = "*")
public class PhieuXuatController {
    @Autowired private PhieuXuatRepository phieuRepo;
    @Autowired private ChiTietPhieuXuatRepository chiTietRepo;
    @Autowired private ThietBiRepository thietBiRepo;
    @Autowired private LichSuGiaoDichRepository historyRepo;

    @GetMapping
    public List<PhieuXuat> getAll() {
        return phieuRepo.findAll();
    }

    @GetMapping("/{id}")
    public java.util.Map<String,Object> getDetail(@PathVariable Long id) {
        PhieuXuat p = phieuRepo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phiếu xuất"));
        List<ThietBi> devices = chiTietRepo.findByPhieuXuatId(id).stream().map(d -> thietBiRepo.findById(d.getThietBiId()).orElse(null)).filter(java.util.Objects::nonNull).toList();
        return java.util.Map.of("phieu", p, "thietBi", devices);
    }

    @Transactional
    @PostMapping
    public PhieuXuat create(@RequestBody PhieuXuat input) {
        if (input.getMaPhieu() == null || input.getMaPhieu().isBlank()
            || input.getNgayXuat() == null
            || input.getNguoiNhan() == null || input.getNguoiNhan().isBlank()
            || input.getBoPhan() == null || input.getBoPhan().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Vui lòng nhập mã phiếu, ngày xuất, người nhận và bộ phận");
        }

        if (phieuRepo.existsByMaPhieu(input.getMaPhieu().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã phiếu xuất đã tồn tại");
        }

        List<Long> ids = input.getDanhSachThietBiId();
        if (ids == null || ids.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phiếu xuất phải có ít nhất một thiết bị");
        }

        Set<Long> uniqueIds = new HashSet<>(ids);
        if (uniqueIds.size() != ids.size() || uniqueIds.contains(null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Danh sách thiết bị bị trùng hoặc không hợp lệ");
        }

        List<ThietBi> devices = thietBiRepo.findAllByIdForUpdate(ids);
        if (devices.size() != ids.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Có thiết bị không tồn tại");
        }

        for (ThietBi tb : devices) {
            if (!"TRONG_KHO".equals(tb.getTrangThai())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Thiết bị Serial " + tb.getSerialNumber() + " không còn trong kho");
            }
        }

        input.setMaPhieu(input.getMaPhieu().trim());
        input.setNguoiNhan(input.getNguoiNhan().trim());
        input.setNgayTao(LocalDateTime.now());
        PhieuXuat saved = phieuRepo.save(input);

        for (ThietBi tb : devices) {
            ChiTietPhieuXuat detail = new ChiTietPhieuXuat();
            detail.setPhieuXuatId(saved.getId());
            detail.setThietBiId(tb.getId());
            chiTietRepo.save(detail);

            tb.setTrangThai("DA_CAP_PHAT");
            tb.setNguoiDangGiu(saved.getNguoiNhan() + " (" + saved.getBoPhan() + ")");
            thietBiRepo.save(tb);

            LichSuGiaoDich history = new LichSuGiaoDich();
            history.setThietBiId(tb.getId());
            history.setLoaiGiaoDich("XUAT_KHO");
            history.setNguoiThucHien(saved.getNguoiTao() == null ? "Thủ kho" : saved.getNguoiTao());
            history.setGhiChu("Phiếu " + saved.getMaPhieu()
                + " | Cấp phát cho: " + saved.getNguoiNhan()
                + " | Bộ phận: " + saved.getBoPhan()
                + (saved.getMucDich() == null ? "" : " | Mục đích: " + saved.getMucDich()));
            history.setThoiGian(LocalDateTime.now());
            historyRepo.save(history);
        }

        return saved;
    }
}