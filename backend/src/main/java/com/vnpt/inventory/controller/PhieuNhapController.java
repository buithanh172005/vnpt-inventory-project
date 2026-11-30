package com.vnpt.inventory.controller;
import com.vnpt.inventory.model.PhieuNhap;
import com.vnpt.inventory.model.ChiTietPhieuNhap;
import com.vnpt.inventory.repository.PhieuNhapRepository;
import com.vnpt.inventory.repository.ChiTietPhieuNhapRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/phieu-nhap")
@CrossOrigin(origins = "*")(origins = "*")
public class PhieuNhapController {
    @Autowired private PhieuNhapRepository phieuNhapRepo;
    @Autowired private ChiTietPhieuNhapRepository chiTietRepo;

    @GetMapping public List<PhieuNhap> getAll() { return phieuNhapRepo.findAll(); }
    
    @PostMapping 
    public PhieuNhap create(@RequestBody PhieuNhap phieuNhap) {
        PhieuNhap savedPhieu = phieuNhapRepo.save(phieuNhap);
        
        if (phieuNhap.getDanhSachThietBiId() != null) {
            for (Long tbId : phieuNhap.getDanhSachThietBiId()) {
                ChiTietPhieuNhap ct = new ChiTietPhieuNhap();
                ct.setPhieuNhapId(savedPhieu.getId());
                ct.setThietBiId(tbId);
                chiTietRepo.save(ct);
            }
        }
        return savedPhieu;
    }
}