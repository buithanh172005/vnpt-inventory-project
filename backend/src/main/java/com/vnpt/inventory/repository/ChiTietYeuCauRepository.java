package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.ChiTietYeuCau;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ChiTietYeuCauRepository extends JpaRepository<ChiTietYeuCau, Long> {

    List<ChiTietYeuCau> findByYeuCauId(Long yeuCauId);

    List<ChiTietYeuCau> findByYeuCauIdIn(Collection<Long> yeuCauIds);

    boolean existsByModelId(Long modelId);
}
