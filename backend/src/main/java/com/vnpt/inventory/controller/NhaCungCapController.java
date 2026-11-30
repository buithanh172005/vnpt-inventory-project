package com.vnpt.inventory.controller;
import com.vnpt.inventory.model.NhaCungCap;
import com.vnpt.inventory.repository.NhaCungCapRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/nha-cung-cap")
@CrossOrigin(origins = "*")(origins = "*")
public class NhaCungCapController {
    @Autowired private NhaCungCapRepository repository;

    @GetMapping public List<NhaCungCap> getAll() { return repository.findAll(); }
    
    @PostMapping public NhaCungCap create(@RequestBody NhaCungCap ncc) {
        return repository.save(ncc);
    }
    
    @DeleteMapping("/{id}") public void delete(@PathVariable Long id) {
        repository.deleteById(id);
    }
}