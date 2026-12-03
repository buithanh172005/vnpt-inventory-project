package com.vnpt.inventory.repository;
import com.vnpt.inventory.model.ThietBi;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Collection;

public interface ThietBiRepository extends JpaRepository<ThietBi, Long> {
    List<ThietBi> findByTenThietBiContainingIgnoreCaseOrMaThietBiContainingIgnoreCaseOrSerialNumberContainingIgnoreCase(String ten, String ma, String serial);
    List<ThietBi> findByHanBaoHanhBeforeAndHanBaoHanhIsNotNull(LocalDate date);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from ThietBi t where t.id in :ids")
    List<ThietBi> findAllByIdForUpdate(@Param("ids") Collection<Long> ids);
    boolean existsBySerialNumber(String serialNumber);
    boolean existsByMaThietBi(String maThietBi);
}
