import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { App as AntApp } from 'antd';
import api, { session } from './api/client';

/* ------------------------------------------------------------------ Nguoi dung */
const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (session.token() ? session.user() : null));

  const login = useCallback((token, u) => {
    session.save(token, u);
    setUser(u);
  }, []);

  const logout = useCallback(() => {
    session.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    if (!session.token()) return;
    api
      .get('/auth/me')
      .then((r) => {
        session.save(null, r.data);
        setUser(r.data);
      })
      .catch(() => {});
  }, []);

  const can = useCallback(
    (...roles) => !!user && (roles.length === 0 || roles.includes(user.vaiTro)),
    [user],
  );

  return <AuthCtx.Provider value={{ user, login, logout, can, setUser }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

/* Nhom quyen dung chung voi backend */
export const KHO = ['ADMIN', 'MANAGER', 'WAREHOUSE'];
export const QUAN_LY = ['ADMIN', 'MANAGER'];

/* ------------------------------------------------------------------ Dieu huong (hash) */
const NavCtx = createContext(null);

function parseHash() {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [path, query] = h.split('?');
  const params = Object.fromEntries(new URLSearchParams(query || ''));
  return { page: path || 'dashboard', params };
}

export function NavProvider({ children }) {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => setRoute(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((page, params) => {
    const q = params ? `?${new URLSearchParams(params).toString()}` : '';
    window.location.hash = `/${page}${q}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  return <NavCtx.Provider value={{ ...route, go }}>{children}</NavCtx.Provider>;
}

export const useNav = () => useContext(NavCtx);

/* ------------------------------------------------------------------ Thong bao giao dien */
/**
 * notify.ok / notify.err: thong bao thong nhat toan ung dung.
 * Loi co danh sach chi tiet (errors[]) duoc hien trong hop thong bao lon, liet ke tung dong.
 */
export function useNotify() {
  const { message, notification } = AntApp.useApp();
  const ok = useCallback(
    (text, desc) => {
      if (desc) notification.success({ message: text, description: desc, placement: 'topRight', duration: 4 });
      else message.success(text);
    },
    [message, notification],
  );
  const err = useCallback(
    (e, fallback = 'Thao tác không thành công') => {
      const msg = e?.message || fallback;
      const list = Array.isArray(e?.errors) ? e.errors : [];
      if (list.length > 1) {
        notification.error({
          message: msg,
          description: (
            <ul className="err-list">
              {list.slice(0, 8).map((x, i) => (
                <li key={i}>
                  {x.dong ? <b>Dòng {x.dong}: </b> : null}
                  {x.thongBao}
                </li>
              ))}
              {list.length > 8 && <li>… và {list.length - 8} lỗi khác</li>}
            </ul>
          ),
          duration: 8,
          placement: 'topRight',
        });
      } else {
        message.error(msg, 4);
      }
    },
    [message, notification],
  );
  const warn = useCallback((text) => message.warning(text), [message]);
  const info = useCallback((text) => message.info(text), [message]);
  return useMemo(() => ({ ok, err, warn, info, message, notification }), [ok, err, warn, info, message, notification]);
}
