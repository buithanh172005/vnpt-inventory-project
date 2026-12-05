// Ket noi toi API tich hop cua VNPT Inventory (xac thuc bang X-API-Key, khong dung tai khoan nguoi dung).
const LS = 'vnpt-factory-conn';

export function getConn() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(LS) || '{}'); } catch { saved = {}; }
  return {
    url: saved.url || import.meta.env.VITE_INVENTORY_URL || 'https://vnpt-inventory-project-production.up.railway.app',
    key: saved.key || import.meta.env.VITE_API_KEY || 'vnpt-factory-demo-2026',
  };
}

export function saveConn(c) {
  try { localStorage.setItem(LS, JSON.stringify(c)); } catch { /* bo qua */ }
}

export async function call(method, path, body) {
  const { url, key } = getConn();
  const base = url.replace(/\/+$/, '').replace(/\/api$/, '');
  let res;
  try {
    res = await fetch(`${base}/api/integration${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-API-Key': key },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Không kết nối được hệ thống kho. Kiểm tra địa chỉ máy chủ trong phần Kết nối (máy chủ Railway có thể đang khởi động, thử lại sau 30 giây).');
  }
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok) {
    const err = new Error(data?.message || `Lỗi ${res.status}`);
    err.errors = data?.errors || [];
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Luu trang thai mo phong (lenh san xuat, lo da giao, don lap dat) tren trinh duyet. */
export function persist(key, init) {
  return [
    () => { try { return JSON.parse(localStorage.getItem(`vnpt-factory-${key}`)) ?? init; } catch { return init; } },
    (v) => { try { localStorage.setItem(`vnpt-factory-${key}`, JSON.stringify(v)); } catch { /* day bo nho */ } },
  ];
}
