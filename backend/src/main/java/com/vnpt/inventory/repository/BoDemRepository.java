package com.vnpt.inventory.repository;

import com.vnpt.inventory.model.BoDem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface BoDemRepository extends JpaRepository<BoDem, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from BoDem b where b.khoa = :khoa")
    Optional<BoDem> findForUpdate(@Param("khoa") String khoa);
}
