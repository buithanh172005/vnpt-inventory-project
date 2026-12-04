import axios from 'axios';

/**
 * Mot diem goi API duy nhat cho toan ung dung.
 *  - Tu gan token dang nhap.
 *  - Chuan hoa moi loi ve { status, message, errors[] } de giao dien hien thi dung ly do.
 *  - Het phien (401) -> phat su kien 'vnpt:session-expired' de App dua ve man dang nhap kem thong bao.
 */
const TOKEN_KEY = 'vnpt_access_token';
const USER_KEY = 'vnpt_user';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  user: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch {
      return null;
    }
  },
  save: (token, user) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

api.interceptors.request.use((config) => {
  const token = session.token();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Chuyen loi axios thanh doi tuong de hien thi. */
export function toApiError(error) {
  if (error?.isApiError) return error;
  const res = error?.response;
  let message;
  let errors = [];
  let status = res?.status ?? 0;
  if (res) {
    const data = res.data;
    message = typeof data === 'object' && data ? data.message : null;
    errors = Array.isArray(data?.errors) ? data.errors : [];
    if (!message) {
      message = {
        400: 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại.',
        401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        403: 'Bạn không có quyền thực hiện thao tác này.',
        404: 'Không tìm thấy dữ liệu yêu cầu.',
        409: 'Dữ liệu bị xung đột hoặc đã thay đổi bởi người khác. Vui lòng tải lại.',
        413: 'Dữ liệu gửi lên quá lớn.',
        429: 'Thao tác quá nhiều lần, vui lòng thử lại sau.',
        502: 'Máy chủ đang khởi động hoặc tạm gián đoạn. Vui lòng thử lại sau ít giây.',
        503: 'Máy chủ đang bảo trì hoặc quá tải. Vui lòng thử lại sau.',
      }[status] || `Máy chủ gặp lỗi (${status}). Vui lòng thử lại hoặc liên hệ quản trị viên.`;
    }
  } else if (error?.code === 'ECONNABORTED') {
    message = 'Máy chủ phản hồi quá lâu. Vui lòng kiểm tra kết nối và thử lại.';
  } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
    message = 'Thiết bị đang mất kết nối mạng. Vui lòng kiểm tra Wi-Fi / 4G.';
  } else {
    message = 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng hoặc thử lại sau.';
  }
  return { isApiError: true, status, message, errors };
}

api.interceptors.response.use(
  (r) => r,
  (error) => {
    const err = toApiError(error);
    const isLogin = error?.config?.url?.includes('/auth/login');
    if (err.status === 401 && !isLogin && session.token()) {
      session.clear();
      window.dispatchEvent(new CustomEvent('vnpt:session-expired', { detail: err.message }));
    }
    return Promise.reject(err);
  },
);

export default api;
