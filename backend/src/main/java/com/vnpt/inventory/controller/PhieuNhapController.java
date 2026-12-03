package com.vnpt.inventory.controller;

import com.vnpt.inventory.model.*;
import com.vnpt.inventory.repository.*;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/phieu-nhap")
public class PhieuNhapController {

    private final PhieuNhapRepository receipts;
    private final ChiTietPhieuNhapRepository details;
    private final ThietBiRepository devices;
    private final LichSuGiaoDichRepository history;
    private final NhaCungCapRepository suppliers;

    public PhieuNhapController(
        PhieuNhapRepository receipts,
        ChiTietPhieuNhapRepository details,
        ThietBiRepository devices,
        LichSuGiaoDichRepository history,
        NhaCungCapRepository suppliers
    ) {
        this.receipts = receipts;
        this.details = details;
        this.devices = devices;
        this.history = history;
        this.suppliers = suppliers;
    }

    @GetMapping
    public List<PhieuNhap> all() {
        return receipts.findAll();
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable Long id) {

        PhieuNhap receipt = receipts.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Không tìm thấy phiếu nhập"
            ));

        List<ThietBi> list = details.findAll().stream()
            .filter(x -> Objects.equals(x.getPhieuNhapId(), id))
            .map(x -> devices.findById(x.getThietBiId()).orElse(null))
            .filter(Objects::nonNull)
            .toList();

        return Map.of(
            "phieu", receipt,
            "thietBi", list
        );
    }

    @PostMapping
    @Transactional
    public PhieuNhap create(@RequestBody PhieuNhap input) {

        if (blank(input.getMaPhieu())
            || input.getNgayNhap() == null
            || input.getNhaCungCapId() == null) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Vui lòng nhập mã phiếu, ngày nhập và nhà cung cấp"
            );
        }

        String code = input.getMaPhieu().trim();

        if (receipts.existsByMaPhieu(code)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Mã phiếu nhập đã tồn tại"
            );
        }

        if (!suppliers.existsById(input.getNhaCungCapId())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Nhà cung cấp không tồn tại"
            );
        }

        List<Long> oldIds = input.getDanhSachThietBiId() == null
            ? new ArrayList<>()
            : input.getDanhSachThietBiId();

        List<ThietBi> newItems = input.getDanhSachThietBiMoi() == null
            ? new ArrayList<>()
            : input.getDanhSachThietBiMoi();

        if (oldIds.contains(null)
            || new HashSet<>(oldIds).size() != oldIds.size()) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Danh sách thiết bị cũ bị trùng hoặc không hợp lệ"
            );
        }

        if (oldIds.isEmpty() && newItems.isEmpty()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Phiếu nhập phải có ít nhất một thiết bị"
            );
        }

        // Kiem tra thiet bi da ton tai
        List<ThietBi> oldDevices = new ArrayList<>();

        if (!oldIds.isEmpty()) {

            oldDevices = devices.findAllByIdForUpdate(oldIds);

            if (oldDevices.size() != oldIds.size()) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Có thiết bị không tồn tại"
                );
            }

            for (ThietBi device : oldDevices) {
                if (!"TRONG_KHO".equals(device.getTrangThai())) {
                    throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Thiết bị Serial " + device.getSerialNumber()
                            + " không ở trạng thái trong kho"
                    );
                }
            }
        }

        // Kiem tra thiet bi moi va Serial trung
        Set<String> serialSet = new HashSet<>();
        Set<String> maSet = new HashSet<>();

        for (ThietBi item : newItems) {

            if (item == null
                || blank(item.getMaThietBi())
                || blank(item.getSerialNumber())
                || blank(item.getTenThietBi())
                || blank(item.getLoaiThietBi())) {

                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mỗi thiết bị mới phải có mã, Serial Number, tên và loại thiết bị"
                );
            }

            String serial = item.getSerialNumber().trim();
            String ma = item.getMaThietBi().trim();

            if (!serialSet.add(serial.toUpperCase(Locale.ROOT))
                || devices.existsBySerialNumber(serial)) {

                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Serial Number đã tồn tại hoặc bị trùng: " + serial
                );
            }

            if (!maSet.add(ma.toUpperCase(Locale.ROOT))
                || devices.existsByMaThietBi(ma)) {

                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Mã thiết bị đã tồn tại hoặc bị trùng: " + ma
                );
            }

            item.setMaThietBi(ma);
            item.setSerialNumber(serial);
            item.setTenThietBi(item.getTenThietBi().trim());
            item.setLoaiThietBi(item.getLoaiThietBi().trim());

            item.setTrangThai("TRONG_KHO");
            item.setNguoiDangGiu(null);
            item.setNhaCungCapId(input.getNhaCungCapId());
            item.setNgayTao(LocalDateTime.now());
        }

        input.setMaPhieu(code);
        input.setNgayTao(LocalDateTime.now());

        PhieuNhap saved = receipts.save(input);

        // Luu thiet bi da ton tai duoc chon
        for (ThietBi device : oldDevices) {

            device.setNhaCungCapId(saved.getNhaCungCapId());
            devices.save(device);

            saveDetailAndHistory(
                saved,
                device,
                "Ghi nhận thiết bị đã có trong kho vào phiếu nhập"
            );
        }

        // Tao thiet bi moi tu phieu nhap
        for (ThietBi item : newItems) {

            try {
                ThietBi savedDevice = devices.saveAndFlush(item);

                saveDetailAndHistory(
                    saved,
                    savedDevice,
                    "Nhập mới thiết bị vào kho"
                );

            } catch (DataIntegrityViolationException ex) {

                throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Mã thiết bị hoặc Serial Number đã tồn tại: "
                        + item.getSerialNumber()
                );
            }
        }

        return saved;
    }

    private void saveDetailAndHistory(
        PhieuNhap receipt,
        ThietBi device,
        String note
    ) {

        ChiTietPhieuNhap detail = new ChiTietPhieuNhap();
        detail.setPhieuNhapId(receipt.getId());
        detail.setThietBiId(device.getId());
        details.save(detail);

        LichSuGiaoDich log = new LichSuGiaoDich();
        log.setThietBiId(device.getId());
        log.setLoaiGiaoDich("NHAP_KHO");
        log.setNguoiThucHien(
            blank(receipt.getNguoiTao())
                ? "Thủ kho"
                : receipt.getNguoiTao()
        );
        log.setGhiChu(
            "Phiếu " + receipt.getMaPhieu() + " | " + note
        );
        log.setThoiGian(LocalDateTime.now());

        history.save(log);
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }
}