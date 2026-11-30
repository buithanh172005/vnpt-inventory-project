package com.vnpt.inventory.controller;
import com.vnpt.inventory.model.ThietBi;
import com.vnpt.inventory.model.LichSuGiaoDich;
import com.vnpt.inventory.repository.ThietBiRepository;
import com.vnpt.inventory.repository.LichSuGiaoDichRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/thiet-bi")
@CrossOrigin(origins = "*")(origins = "*")
public class ThietBiController {
    @Autowired private ThietBiRepository repository;
    @Autowired private LichSuGiaoDichRepository historyRepository;

    @GetMapping public List<ThietBi> getAll() { return repository.findAll(); }
    
    @GetMapping("/search") public List<ThietBi> search(@RequestParam String keyword) {
        return repository.findByTenThietBiContainingIgnoreCaseOrMaThietBiContainingIgnoreCaseOrSerialNumberContainingIgnoreCase(keyword, keyword, keyword);
    }

    // API Láº¥y danh sÃ¡ch cáº£nh bÃ¡o sáº¯p háº¿t báº£o hÃ nh
    @GetMapping("/canh-bao-bao-hanh")
    public List<ThietBi> getWarrantyWarning() {
        LocalDate warningDate = LocalDate.now().plusDays(30);
        return repository.findByHanBaoHanhBeforeAndHanBaoHanhIsNotNull(warningDate);
    }
    
    @PostMapping public ThietBi create(@RequestBody ThietBi thietBi) {
        thietBi.setNgayTao(LocalDateTime.now()); 
        if(thietBi.getTrangThai() == null || thietBi.getTrangThai().isEmpty()){
            thietBi.setTrangThai("TRONG_KHO");
        }
        ThietBi saved = repository.save(thietBi);
        saveHistory(saved.getId(), "NHAP_KHO", "Thá»§ kho", "Nháº­p thiáº¿t bá»‹ má»›i vÃ o kho");
        return saved;
    }
    
    @PutMapping("/{id}/trang-thai") 
    public ThietBi updateStatus(@PathVariable Long id, @RequestBody Map<String, String> updateData) {
        ThietBi tb = repository.findById(id).orElseThrow();
        String trangThai = updateData.get("trangThai");
        String nguoiDangGiu = updateData.get("nguoiDangGiu");
        String mucDich = updateData.get("mucDich");

        tb.setTrangThai(trangThai);
        tb.setNguoiDangGiu(nguoiDangGiu);
        ThietBi saved = repository.save(tb);
        
        String action = trangThai.equals("TRONG_KHO") ? "THU_HOI" : "XUAT_KHO";
        String note = action.equals("XUAT_KHO") ? "Cáº¥p phÃ¡t cho: " + nguoiDangGiu + (mucDich != null && !mucDich.isEmpty() ? " | Má»¥c Ä‘Ã­ch: " + mucDich : "") : "Thu há»“i vá» kho";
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
        ls.setNguoiThucHien(nguoiThucHien != null ? nguoiThucHien : "Há»‡ thá»‘ng");
        ls.setGhiChu(ghiChu);
        ls.setThoiGian(LocalDateTime.now());
        historyRepository.save(ls);
    }
}