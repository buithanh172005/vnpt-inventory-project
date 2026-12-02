package com.vnpt.inventory.controller;

import com.vnpt.inventory.model.LichSuGiaoDich;
import com.vnpt.inventory.repository.LichSuGiaoDichRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/lich-su")
@CrossOrigin(origins = "*")
public class LichSuGiaoDichController {
    @Autowired private LichSuGiaoDichRepository repository;

    @GetMapping
    public List<LichSuGiaoDich> getAll() {
        return repository.findAllByOrderByThoiGianDesc();
    }
}