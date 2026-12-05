package com.vnpt.inventory.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Du lieu giao dien gui len cho cac nghiep vu. */
public final class Requests {

    private Requests() {
    }

    public record LoginRequest(String username, String password) {
    }

    public record DoiMatKhauRequest(String matKhauCu, String matKhauMoi) {
    }

    public record TaiKhoanRequest(String tenDangNhap, String matKhau, String hoTen, String email,
                                  String soDienThoai, String boPhan, String vaiTro, Boolean kichHoat) {
    }

    // ---------------- Nhap kho ----------------
    public record DongNhap(Long modelId, String serialNumber, String tenThietBi, String loaiThietBi,
                           String viTriKho, BigDecimal giaNhap, LocalDate hanBaoHanh, String ghiChu) {
    }

    public record PhieuNhapRequest(LocalDate ngayNhap, Long nhaCungCapId, String soChungTu, String nguoiGiao,
                                   String viTriKhoMacDinh, String ghiChu, List<DongNhap> thietBi) {
    }

    // ---------------- Xuat kho ----------------
    public record PhieuXuatRequest(LocalDate ngayXuat, String nguoiNhan, String boPhan, String mucDich,
                                   String khachHang, Long yeuCauId, String ghiChu,
                                   List<Long> thietBiIds, List<String> serials) {
    }

    // ---------------- Thu hoi ----------------
    public record DongThuHoi(Long thietBiId, String serialNumber, String tinhTrang, String ghiChu) {
    }

    public record PhieuThuHoiRequest(LocalDate ngayThuHoi, String nguoiTra, String boPhan, String lyDo,
                                     String ghiChu, List<DongThuHoi> thietBi) {
    }

    // ---------------- Xu ly: bao hong / bao hanh / thanh ly ----------------
    public record DongXuLy(Long thietBiId, String serialNumber, String ketQua, String ghiChu) {
    }

    public record PhieuXuLyRequest(String loai, LocalDate ngayXuLy, String doiTac, String soBienBan,
                                   String ghiChu, List<DongXuLy> thietBi) {
    }

    // ---------------- Yeu cau cap phat ----------------
    public record DongYeuCau(Long modelId, Integer soLuong) {
    }

    public record YeuCauRequest(String boPhan, String mucDich, String khachHang, LocalDate ngayCan,
                                String ghiChu, List<DongYeuCau> chiTiet) {
    }

    public record DuyetRequest(String ghiChu) {
    }

    // ---------------- Chung ----------------
    public record HuyRequest(String lyDo) {
    }

    public record KiemKeRequest(String phamVi, String ghiChu) {
    }

    public record QuetRequest(String serial) {
    }

    public record TraCuuNhieuRequest(List<String> serials) {
    }

    public record CapNhatThietBiRequest(String tenThietBi, String viTriKho, LocalDate hanBaoHanh,
                                        BigDecimal giaNhap, Long modelId, String ghiChu) {
    }

    public record ChuyenViTriRequest(List<Long> thietBiIds, String viTriKho, String ghiChu) {
    }

    public record DaDocRequest(List<Long> ids) {
    }

    // ---------------- Tich hop he thong ngoai (nha may / he thong lap dat) ----------------
    public record NccInfo(String ten, String maSoThue, String diaChi, String soDienThoai, String email) {
    }

    public record AsnThung(String maThung, String maModel, BigDecimal donGia, LocalDate ngaySanXuat, List<String> serials) {
    }

    /** Thong bao giao hang (ASN) tu nha may / nha cung cap. */
    public record AsnRequest(String maLo, String soDonHang, String heThongNguon, NccInfo nhaCungCap,
                             LocalDate ngayDuKien, String ghiChu, List<AsnThung> thung) {
    }

    public record QuetMaRequest(String ma) {
    }

    public record XuLyNgoaiLeRequest(String huong, Long modelId, String ghiChu) {
    }

    public record DongDonLapDat(String maModel, Integer soLuong) {
    }

    /** Don lap dat tu he thong quan ly dich vu (vd: khach dang ky FiberVNN). */
    public record DonLapDatRequest(String maDon, String khachHang, String diaChi, String goiCuoc, String boPhan,
                                   String kyThuatVien, LocalDate ngayHen, List<DongDonLapDat> thietBi) {
    }

    public record CauHinhTuDongRequest(Boolean nhapTuDong, Boolean tuDongDuyet, Integer dinhMucTuDuyet) {
    }
}
