package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ModelThietBi;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ModelThietBiRepository extends JpaRepository<ModelThietBi, Long> {

    boolean existsByMaModelIgnoreCase(String maModel);

    Optional<ModelThietBi> findFirstByMaModelIgnoreCase(String maModel);
}
