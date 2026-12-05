package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.NhaCungCap;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NhaCungCapRepository extends JpaRepository<NhaCungCap, Long> {

    boolean existsByTenNccIgnoreCase(String tenNcc);

    java.util.Optional<NhaCungCap> findFirstByTenNccIgnoreCase(String tenNcc);

    java.util.Optional<NhaCungCap> findFirstByMaSoThue(String maSoThue);
}
