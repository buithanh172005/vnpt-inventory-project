package com.vnpt.inventory.controller;

import com.vnpt.inventory.model.NhaCungCap;
import com.vnpt.inventory.repository.NhaCungCapRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/api/nha-cung-cap")
@CrossOrigin(origins = "*")
public class NhaCungCapController {
    @Autowired private NhaCungCapRepository repository;

    @GetMapping
    public List<NhaCungCap> getAll() {
        return repository.findAll();
    }

    @PostMapping
    public NhaCungCap create(@RequestBody NhaCungCap ncc) {
        if (ncc.getTenNcc() == null || ncc.getTenNcc().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên nhà cung cấp là bắt buộc");
        }
        return repository.save(ncc);
    }

    @PutMapping("/{id}")
    public NhaCungCap update(@PathVariable Long id, @RequestBody NhaCungCap input) {
        NhaCungCap current = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp"));

        if (input.getTenNcc() == null || input.getTenNcc().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên nhà cung cấp là bắt buộc");
        }

        current.setTenNcc(input.getTenNcc());
        current.setSoDienThoai(input.getSoDienThoai());
        current.setDiaChi(input.getDiaChi());
        current.setEmail(input.getEmail());
        return repository.save(current);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        try {
            if (!repository.existsById(id)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp");
            }
            repository.deleteById(id);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Nhà cung cấp đang được dữ liệu khác sử dụng");
        }
    }
}