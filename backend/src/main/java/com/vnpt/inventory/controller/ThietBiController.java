package com.vnpt.inventory.controller;

import com.vnpt.inventory.model.ThietBi;
import com.vnpt.inventory.model.LichSuGiaoDich;
import com.vnpt.inventory.repository.ThietBiRepository;
import com.vnpt.inventory.repository.LichSuGiaoDichRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/thiet-bi")
@CrossOrigin(origins = "*")
public class ThietBiController {
    @Autowired private ThietBiRepository repository;
    @Autowired private LichSuGiaoDichRepository historyRepository;

    @GetMapping
    public List<ThietBi> getAll() {
        return repository.findAll();
    }

    @GetMapping("/search")
    public List<ThietBi> search(@RequestParam String keyword) {
        return repository.findByTenThietBiContainingIgnoreCaseOrMaThietBiContainingIgnoreCaseOrSerialNumberContainingIgnoreCase(
            keyword, keyword, keyword
        );
    }

    @GetMapping("/canh-bao-bao-hanh")
    public List<ThietBi> getWarrantyWarning() {
        LocalDate warningDate = LocalDate.now().plusDays(30);
        return repository.findByHanBaoHanhBeforeAndHanBaoHanhIsNotNull(warningDate);
    }

    @PostMapping
    public ThietBi create(@RequestBody ThietBi thietBi) {
        if (thietBi.getMaThietBi() == null || thietBi.getMaThietBi().isBlank()
            || thietBi.getSerialNumber() == null || thietBi.getSerialNumber().isBlank()
            || thietBi.getTenThietBi() == null || thietBi.getTenThietBi().isBlank()
            || thietBi.getLoaiThietBi() == null || thietBi.getLoaiThietBi().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu thông tin thiết bị bắt buộc");
        }

        thietBi.setNgayTao(LocalDateTime.now());
        if (thietBi.getTrangThai() == null || thietBi.getTrangThai().isBlank()) {
            thietBi.setTrangThai("TRONG_KHO");
        }

        try {
            ThietBi saved = repository.save(thietBi);
            saveHistory(saved.getId(), "NHAP_KHO", "Thủ kho", "Nhập thiết bị mới vào kho");
            return saved;
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Serial đã tồn tại hoặc dữ liệu vi phạm ràng buộc");
        }
    }

    @PutMapping("/{id}")
    public ThietBi update(@PathVariable Long id, @RequestBody ThietBi input) {
        ThietBi current = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy thiết bị"));

        if (input.getMaThietBi() == null || input.getMaThietBi().isBlank()
            || input.getTenThietBi() == null || input.getTenThietBi().isBlank()
            || input.getLoaiThietBi() == null || input.getLoaiThietBi().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu thông tin thiết bị bắt buộc");
        }

        current.setMaThietBi(input.getMaThietBi());
        current.setTenThietBi(input.getTenThietBi());
        current.setLoaiThietBi(input.getLoaiThietBi());
        current.setViTriKho(input.getViTriKho());
        current.setHanBaoHanh(input.getHanBaoHanh());
        current.setNhaCungCapId(input.getNhaCungCapId());

        try {
            return repository.save(current);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Dữ liệu không hợp lệ");
        }
    }

    @PutMapping("/{id}/trang-thai")
    public ThietBi updateStatus(@PathVariable Long id, @RequestBody Map<String, String> updateData) {
        ThietBi tb = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy thiết bị"));

        String trangThai = updateData.get("trangThai");
        if (!"TRONG_KHO".equals(trangThai) && !"DA_CAP_PHAT".equals(trangThai)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái không hợp lệ");
        }

        String nguoiDangGiu = updateData.get("nguoiDangGiu");
        String mucDich = updateData.get("mucDich");

        if ("DA_CAP_PHAT".equals(trangThai)
            && (nguoiDangGiu == null || nguoiDangGiu.isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cần có người nhận thiết bị");
        }

        tb.setTrangThai(trangThai);
        tb.setNguoiDangGiu(nguoiDangGiu);
        ThietBi saved = repository.save(tb);

        String action = "TRONG_KHO".equals(trangThai) ? "THU_HOI" : "XUAT_KHO";
        String note = "XUAT_KHO".equals(action)
            ? "Cấp phát cho: " + nguoiDangGiu
                + (mucDich != null && !mucDich.isBlank() ? " | Mục đích: " + mucDich : "")
            : "Thu hồi về kho";

        saveHistory(saved.getId(), action, nguoiDangGiu, note);
        return saved;
    }

    @GetMapping("/{id}/lich-su")
    public List<LichSuGiaoDich> getHistory(@PathVariable Long id) {
        return historyRepository.findByThietBiIdOrderByThoiGianDesc(id);
    }

    private void saveHistory(Long thietBiId, String action, String nguoiThucHien, String ghiChu) {
        LichSuGiaoDich ls = new LichSuGiaoDich();
        ls.setThietBiId(thietBiId);
        ls.setLoaiGiaoDich(action);
        ls.setNguoiThucHien(nguoiThucHien != null ? nguoiThucHien : "Hệ thống");
        ls.setGhiChu(ghiChu);
        ls.setThoiGian(LocalDateTime.now());
        historyRepository.save(ls);
    }
}