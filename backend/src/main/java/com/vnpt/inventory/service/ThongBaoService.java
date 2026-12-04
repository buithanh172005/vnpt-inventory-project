package com.vnpt.inventory.service;

import com.vnpt.inventory.model.TaiKhoan;
import com.vnpt.inventory.model.ThongBao;
import com.vnpt.inventory.model.ThongBaoDaDoc;
import com.vnpt.inventory.repository.ThongBaoDaDocRepository;
import com.vnpt.inventory.repository.ThongBaoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

/** Thong bao trong ung dung (chuong thong bao o thanh tieu de). */
@Service
public class ThongBaoService {

    public static final String INFO = "INFO";
    public static final String SUCCESS = "SUCCESS";
    public static final String WARNING = "WARNING";
    public static final String ERROR = "ERROR";

    private final ThongBaoRepository repo;
    private final ThongBaoDaDocRepository readRepo;

    public ThongBaoService(ThongBaoRepository repo, ThongBaoDaDocRepository readRepo) {
        this.repo = repo;
        this.readRepo = readRepo;
    }

    public ThongBao guiVaiTro(String loai, String mucDo, String tieuDe, String noiDung, String lienKet, String... vaiTro) {
        ThongBao t = new ThongBao();
        t.setLoai(loai);
        t.setMucDo(mucDo);
        t.setTieuDe(tieuDe);
        t.setNoiDung(noiDung);
        t.setLienKet(lienKet);
        t.setVaiTroNhan(vaiTro == null || vaiTro.length == 0 ? null : String.join(",", vaiTro));
        return repo.save(t);
    }

    public ThongBao guiNguoi(String tenDangNhap, String loai, String mucDo, String tieuDe, String noiDung, String lienKet) {
        ThongBao t = new ThongBao();
        t.setLoai(loai);
        t.setMucDo(mucDo);
        t.setTieuDe(tieuDe);
        t.setNoiDung(noiDung);
        t.setLienKet(lienKet);
        t.setNguoiNhan(tenDangNhap);
        return repo.save(t);
    }

    /** Thong bao tu dong co khoa chong trung (vd: moi ngay chi 1 thong bao bao hanh). */
    public boolean guiTuDong(String khoaTrung, String loai, String mucDo, String tieuDe, String noiDung,
                             String lienKet, String... vaiTro) {
        if (repo.existsByKhoaTrung(khoaTrung)) {
            return false;
        }
        ThongBao t = new ThongBao();
        t.setKhoaTrung(khoaTrung);
        t.setLoai(loai);
        t.setMucDo(mucDo);
        t.setTieuDe(tieuDe);
        t.setNoiDung(noiDung);
        t.setLienKet(lienKet);
        t.setVaiTroNhan(vaiTro == null || vaiTro.length == 0 ? null : String.join(",", vaiTro));
        repo.save(t);
        return true;
    }

    private boolean nhinThay(ThongBao t, TaiKhoan u) {
        if (t.getNguoiNhan() != null) {
            return t.getNguoiNhan().equals(u.getTenDangNhap());
        }
        if (t.getVaiTroNhan() == null || t.getVaiTroNhan().isBlank()) {
            return true;
        }
        return Arrays.asList(t.getVaiTroNhan().split(",")).contains(u.getVaiTro());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> danhSach(TaiKhoan u, int limit) {
        List<ThongBao> visible = repo.findTop300ByOrderByNgayTaoDescIdDesc().stream()
            .filter(t -> nhinThay(t, u))
            .limit(limit)
            .toList();
        Set<Long> read = new HashSet<>();
        if (!visible.isEmpty()) {
            readRepo.findByTenDangNhapAndThongBaoIdIn(u.getTenDangNhap(), visible.stream().map(ThongBao::getId).toList())
                .forEach(r -> read.add(r.getThongBaoId()));
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (ThongBao t : visible) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", t.getId());
            m.put("loai", t.getLoai());
            m.put("mucDo", t.getMucDo());
            m.put("tieuDe", t.getTieuDe());
            m.put("noiDung", t.getNoiDung());
            m.put("lienKet", t.getLienKet());
            m.put("ngayTao", t.getNgayTao());
            m.put("daDoc", read.contains(t.getId()));
            out.add(m);
        }
        return out;
    }

    @Transactional
    public void danhDauDaDoc(TaiKhoan u, Collection<Long> ids) {
        for (Long id : ids) {
            if (id != null && !readRepo.existsByThongBaoIdAndTenDangNhap(id, u.getTenDangNhap())) {
                ThongBaoDaDoc r = new ThongBaoDaDoc(id, u.getTenDangNhap());
                r.setThoiGian(LocalDateTime.now());
                readRepo.save(r);
            }
        }
    }
}
