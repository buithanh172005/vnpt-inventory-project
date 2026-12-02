package com.vnpt.inventory.repository;
import com.vnpt.inventory.model.ThietBi;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface ThietBiRepository extends JpaRepository<ThietBi, Long> {
    List<ThietBi> findByTenThietBiContainingIgnoreCaseOrMaThietBiContainingIgnoreCaseOrSerialNumberContainingIgnoreCase(String ten, String ma, String serial);
    List<ThietBi> findByHanBaoHanhBeforeAndHanBaoHanhIsNotNull(LocalDate date);
}