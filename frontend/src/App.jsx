import { Suspense, lazy, useEffect } from 'react';
import { App as AntApp, ConfigProvider, Result, Button, Spin } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { AuthProvider, KHO, NavProvider, useAuth, useNav, useNotify } from './context';
import Shell from './components/Shell';
import Login from './pages/Login';
import { BRAND } from './utils/format';

const pages = {
  dashboard: lazy(() => import('./pages/Dashboard')),
  'tra-cuu': lazy(() => import('./pages/TraCuu')),
  'thiet-bi': lazy(() => import('./pages/ThietBi')),
  'nhan-hang': lazy(() => import('./pages/NhanHang')),
  'phieu-nhap': lazy(() => import('./pages/PhieuNhap')),
  'phieu-xuat': lazy(() => import('./pages/PhieuXuat')),
  'phieu-thu-hoi': lazy(() => import('./pages/PhieuThuHoi')),
  'xu-ly': lazy(() => import('./pages/XuLy')),
  'kiem-ke': lazy(() => import('./pages/KiemKe')),
  'yeu-cau': lazy(() => import('./pages/YeuCau')),
  'bao-cao': lazy(() => import('./pages/BaoCao')),
  'lich-su': lazy(() => import('./pages/LichSu')),
  'danh-muc': lazy(() => import('./pages/DanhMuc')),
  'tai-khoan': lazy(() => import('./pages/TaiKhoan')),
};

/** Trang chi danh cho mot so vai tro. */
const ACCESS = {
  'nhan-hang': KHO, 'phieu-nhap': KHO, 'phieu-xuat': KHO, 'phieu-thu-hoi': KHO, 'xu-ly': KHO, 'kiem-ke': KHO, 'bao-cao': KHO,
  'tai-khoan': ['ADMIN'],
};

const theme = {
  token: {
    colorPrimary: BRAND,
    colorInfo: BRAND,
    colorSuccess: '#16a34a',
    colorWarning: '#d97706',
    colorError: '#dc2626',
    borderRadius: 8,
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 14,
    colorBgLayout: '#f3f6fa',
    colorText: '#1e293b',
    colorTextSecondary: '#64748b',
    colorBorderSecondary: '#e8edf3',
    motionDurationMid: '0.22s',
  },
  components: {
    Menu: { darkItemBg: 'transparent', darkSubMenuItemBg: 'transparent', darkItemSelectedBg: 'rgba(255,255,255,0.16)', darkItemHoverBg: 'rgba(255,255,255,0.08)', itemBorderRadius: 8, darkGroupTitleColor: 'rgba(255,255,255,0.45)' },
    Table: { headerBg: '#f6f8fb', headerColor: '#475569', rowHoverBg: '#f3f8fe' },
    Card: { borderRadiusLG: 14 },
    Button: { primaryShadow: '0 4px 10px rgba(16,96,176,0.22)' },
  },
};

function Page() {
  const { page, go } = useNav();
  const { can } = useAuth();
  const Comp = pages[page];
  if (!Comp) {
    return <Result status="404" title="Không tìm thấy trang" extra={<Button type="primary" onClick={() => go('dashboard')}>Về bảng điều khiển</Button>} />;
  }
  if (ACCESS[page] && !can(...ACCESS[page])) {
    return <Result status="403" title="Không có quyền truy cập" subTitle="Chức năng này dành cho bộ phận kho. Liên hệ quản trị viên nếu bạn cần quyền."
      extra={<Button type="primary" onClick={() => go('dashboard')}>Về bảng điều khiển</Button>} />;
  }
  return (
    <Suspense fallback={<div className="page-loading"><Spin size="large" /></div>}>
      <Comp />
    </Suspense>
  );
}

function Root() {
  const { user, logout } = useAuth();
  const notify = useNotify();
  useEffect(() => {
    const on = (e) => {
      logout();
      notify.notification.warning({ message: 'Phiên đăng nhập đã kết thúc', description: e.detail, placement: 'topRight' });
    };
    window.addEventListener('vnpt:session-expired', on);
    return () => window.removeEventListener('vnpt:session-expired', on);
  }, [logout, notify.notification]);

  if (!user) return <Login />;
  return (
    <Shell>
      <Page />
    </Shell>
  );
}

export default function App() {
  return (
    <ConfigProvider locale={viVN} theme={theme} modal={{ mask: { closable: false } }} drawer={{ mask: { closable: false } }}>
      <AntApp message={{ maxCount: 3, top: 70 }} notification={{ placement: 'topRight' }}>
        <AuthProvider>
          <NavProvider>
            <Root />
          </NavProvider>
        </AuthProvider>
      </AntApp>
    </ConfigProvider>
  );
}
