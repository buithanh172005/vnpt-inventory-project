import dayjs from 'dayjs';

export const BRAND = '#1060b0';
/** Ten don vi in tren chung tu - sua theo don vi thuc tap. */
export const ORG_NAME = 'VNPT HẢI PHÒNG - TRUNG TÂM VIỄN THÔNG KIẾN AN';
export const ORG_SUB = 'Kho vật tư thiết bị Kiến An - TP. Hải Phòng';

const nf = new Intl.NumberFormat('vi-VN');
export const fmtNum = (v) => nf.format(Number(v || 0));
export const fmtMoney = (v) => (v == null || v === '' ? '—' : `${nf.format(Math.round(Number(v)))} ₫`);
export const fmtMoneyShort = (v) => {
  const n = Number(v || 0);
  if (n >= 1e9) return `${(n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  if (n >= 1e6) return `${(n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`;
  return nf.format(n);
};
export const fmtDate = (v) => (v ? dayjs(v).format('DD/MM/YYYY') : '—');
export const fmtDateTime = (v) => (v ? dayjs(v).format('DD/MM/YYYY HH:mm') : '—');
export const fromNow = (v) => {
  if (!v) return '';
  const m = dayjs().diff(dayjs(v), 'minute');
  if (m < 1) return 'vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  return fmtDate(v);
};

/** Trang thai thiet bi: mau theo y nghia (trang thai), luon di kem nhan chu. */
export const DEVICE_STATUS = {
  TRONG_KHO: { label: 'Trong kho', color: 'success', hex: '#16a34a' },
  DA_CAP_PHAT: { label: 'Đã cấp phát', color: 'processing', hex: '#257de0' },
  HONG: { label: 'Hỏng - chờ xử lý', color: 'error', hex: '#dc2626' },
  DANG_BAO_HANH: { label: 'Đang bảo hành', color: 'warning', hex: '#d97706' },
  DA_THANH_LY: { label: 'Đã thanh lý', color: 'default', hex: '#94a3b8' },
  DA_HUY: { label: 'Đã hủy', color: 'default', hex: '#94a3b8' },
};
export const STATUS_ORDER = ['TRONG_KHO', 'DA_CAP_PHAT', 'HONG', 'DANG_BAO_HANH', 'DA_THANH_LY'];

export const TX_TYPES = {
  NHAP_KHO: { label: 'Nhập kho', color: 'green' },
  XUAT_KHO: { label: 'Xuất kho', color: 'blue' },
  THU_HOI: { label: 'Thu hồi', color: 'cyan' },
  BAO_HONG: { label: 'Báo hỏng', color: 'red' },
  GUI_BAO_HANH: { label: 'Gửi bảo hành', color: 'orange' },
  NHAN_BAO_HANH: { label: 'Nhận bảo hành', color: 'gold' },
  THANH_LY: { label: 'Thanh lý', color: 'default' },
  CAP_NHAT: { label: 'Cập nhật', color: 'purple' },
  HUY_PHIEU: { label: 'Hủy phiếu', color: 'magenta' },
};

export const REQ_STATUS = {
  CHO_DUYET: { label: 'Chờ duyệt', color: 'gold' },
  DA_DUYET: { label: 'Đã duyệt - chờ xuất', color: 'blue' },
  DA_XUAT: { label: 'Đã xuất kho', color: 'green' },
  TU_CHOI: { label: 'Từ chối', color: 'red' },
  DA_HUY: { label: 'Đã hủy', color: 'default' },
};

export const ROLE_LABEL = {
  ADMIN: 'Quản trị hệ thống',
  MANAGER: 'Trưởng kho',
  WAREHOUSE: 'Thủ kho',
  TECHNICIAN: 'Kỹ thuật viên',
};

export const XU_LY_TYPES = {
  BAO_HONG: { label: 'Báo hỏng', color: 'red', from: 'Trong kho → Hỏng' },
  GUI_BAO_HANH: { label: 'Gửi bảo hành', color: 'orange', from: 'Trong kho / Hỏng → Đang bảo hành' },
  NHAN_BAO_HANH: { label: 'Nhận bảo hành về', color: 'gold', from: 'Đang bảo hành → Trong kho / Hỏng' },
  THANH_LY: { label: 'Thanh lý', color: 'default', from: 'Hỏng / Trong kho → Đã thanh lý' },
};

export const normSerial = (s) => String(s || '').replace(/\s+/g, '').toUpperCase();

/** Am bao khi quet ma: ok = tieng cao, loi = tieng tram. */
let audioCtx;
export function beep(ok = true) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = ok ? 1250 : 320;
    o.type = ok ? 'sine' : 'square';
    g.gain.value = 0.06;
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + (ok ? 0.09 : 0.25));
    if (navigator.vibrate) navigator.vibrate(ok ? 40 : [60, 40, 60]);
  } catch {
    /* trinh duyet khong ho tro am thanh */
  }
}
