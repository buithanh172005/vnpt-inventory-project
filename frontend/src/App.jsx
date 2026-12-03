import React, { useState } from 'react';
import { Layout, Menu, ConfigProvider, Button, Avatar, Tooltip, Tag } from 'antd';
import {
  DashboardOutlined, DatabaseOutlined, LogoutOutlined, ShopOutlined,
  FileAddOutlined, MenuFoldOutlined, MenuUnfoldOutlined, UserOutlined,
  ExportOutlined, HistoryOutlined, TeamOutlined, BarChartOutlined,
  RollbackOutlined, CloudServerOutlined
} from '@ant-design/icons';
import viVN from 'antd/locale/vi_VN';

import Dashboard from './components/Dashboard';
import ThietBiList from './components/ThietBiList';
import NhaCungCap from './components/NhaCungCap';
import PhieuNhap from './components/PhieuNhap';
import PhieuXuat from './components/PhieuXuat';
import LichSuGiaoDich from './components/LichSuGiaoDich';
import PhieuThuHoi from './components/PhieuThuHoi';
import BaoCao from './components/BaoCao';
import QuanLyTaiKhoan from './components/QuanLyTaiKhoan';
import axiosClient from './api/axiosClient';
import Login from './components/Login';
import 'antd/dist/reset.css';

const { Header, Content, Sider } = Layout;

const pageTitles = {
  dashboard: 'Bảng điều khiển',
  'thiet-bi': 'Danh sách thiết bị',
  'phieu-nhap': 'Phiếu nhập kho',
  'phieu-xuat': 'Phiếu xuất kho',
  'phieu-thu-hoi': 'Phiếu thu hồi',
  'lich-su': 'Lịch sử giao dịch',
  'nha-cung-cap': 'Nhà cung cấp',
  'bao-cao': 'Báo cáo & bảo hành',
  'tai-khoan': 'Tài khoản & phân quyền',
};

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('vnpt_user') || 'null');
    } catch {
      return null;
    }
  });
  const isLoggedIn = !!localStorage.getItem('vnpt_access_token') && !!user;
  const [selectedMenu, setSelectedMenu] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const role = user?.vaiTro;
  const roleLabel =
    ({ ADMIN: 'Quản trị viên', WAREHOUSE: 'Thủ kho', TECHNICIAN: 'Kỹ thuật viên' })[role] ||
    'Người dùng';

  const menuItems = [
    {
      type: 'group',
      label: 'TỔNG QUAN',
      children: [{ key: 'dashboard', icon: <DashboardOutlined />, label: 'Bảng điều khiển' }],
    },
    {
      type: 'group',
      label: 'QUẢN LÝ KHO',
      children: [
        { key: 'thiet-bi', icon: <DatabaseOutlined />, label: 'Danh sách thiết bị' },
        ...(role === 'TECHNICIAN'
          ? []
          : [
              { key: 'phieu-nhap', icon: <FileAddOutlined />, label: 'Phiếu nhập kho' },
              { key: 'phieu-xuat', icon: <ExportOutlined />, label: 'Phiếu xuất kho' },
              { key: 'phieu-thu-hoi', icon: <RollbackOutlined />, label: 'Phiếu thu hồi' },
            ]),
        { key: 'lich-su', icon: <HistoryOutlined />, label: 'Lịch sử giao dịch' },
      ],
    },
    {
      type: 'group',
      label: 'DANH MỤC',
      children: [{ key: 'nha-cung-cap', icon: <ShopOutlined />, label: 'Nhà cung cấp' }],
    },
    {
      type: 'group',
      label: 'BÁO CÁO & HỆ THỐNG',
      children: [
        { key: 'bao-cao', icon: <BarChartOutlined />, label: 'Báo cáo & bảo hành' },
        ...(role === 'ADMIN'
          ? [{ key: 'tai-khoan', icon: <TeamOutlined />, label: 'Tài khoản & phân quyền' }]
          : []),
      ],
    },
  ];

  React.useEffect(() => {
    if (localStorage.getItem('vnpt_access_token')) {
      axiosClient
        .get('/auth/me')
        .then((r) => {
          setUser(r.data);
          localStorage.setItem('vnpt_user', JSON.stringify(r.data));
        })
        .catch(() => {
          localStorage.removeItem('vnpt_access_token');
          localStorage.removeItem('vnpt_user');
          setUser(null);
        });
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('vnpt_access_token');
    localStorage.removeItem('vnpt_user');
    setUser(null);
    setSelectedMenu('dashboard');
  };

  const themeConfig = {
    token: {
      colorPrimary: '#0066cc',
      borderRadius: 8,
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: 13.5,
      colorBgLayout: '#f3f6fa',
      colorText: '#1e293b',
      colorTextSecondary: '#64748b',
      colorBorder: '#e2e8f0',
    },
    components: {
      Menu: {
        darkItemBg: 'transparent',
        darkItemSelectedBg: '#0066cc',
        darkItemHoverBg: 'rgba(255, 255, 255, 0.08)',
        itemBorderRadius: 8,
      },
      Table: {
        headerBg: '#f8fafc',
        headerColor: '#475569',
        borderColor: '#e2e8f0',
      },
      Card: {
        borderRadiusLG: 12,
      },
    },
  };

  if (!isLoggedIn) {
    return (
      <ConfigProvider locale={viVN} theme={themeConfig}>
        <Login onLoginSuccess={(u) => setUser(u)} />
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider locale={viVN} theme={themeConfig}>
      <Layout className="vnpt-app-layout">
        <Sider
          className="vnpt-sidebar"
          width={248}
          collapsedWidth={72}
          collapsible
          collapsed={collapsed}
          trigger={null}
          breakpoint="lg"
          onBreakpoint={setCollapsed}
        >
          <div className="vnpt-brand">
            <div className="vnpt-brand-icon">
              <CloudServerOutlined />
            </div>
            {!collapsed && (
              <div className="vnpt-brand-text">
                <div className="vnpt-brand-name">VNPT</div>
                <div className="vnpt-brand-subtitle">INVENTORY</div>
              </div>
            )}
          </div>

          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[selectedMenu]}
            items={menuItems}
            onClick={(e) => setSelectedMenu(e.key)}
            className="vnpt-main-menu"
          />

          {!collapsed && (
            <div className="vnpt-sidebar-footer">
              <div className="vnpt-footer-title">VNPT INVENTORY</div>
              <div className="vnpt-footer-subtitle">Quản lý kho thiết bị mạng</div>
            </div>
          )}
        </Sider>

        <Layout className="vnpt-main-layout">
          <Header className="vnpt-header">
            <div className="vnpt-header-left">
              <Button
                type="text"
                className="vnpt-collapse-button"
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setCollapsed(!collapsed)}
              />
              <div className="vnpt-breadcrumb">
                <span>VNPT INVENTORY</span>
                <span className="vnpt-breadcrumb-sep">/</span>
                <strong>{pageTitles[selectedMenu]}</strong>
              </div>
            </div>

            <div className="vnpt-header-right">
              <Tag color="blue" className="vnpt-env-tag">Kho VNPT</Tag>
              <div className="vnpt-header-divider" />
              <div className="vnpt-user-info">
                <Avatar icon={<UserOutlined />} className="vnpt-user-avatar" />
                <div className="vnpt-user-text">
                  <div className="vnpt-user-name">{user?.tenDangNhap || 'admin'}</div>
                  <div className="vnpt-user-role">{roleLabel}</div>
                </div>
              </div>
              <Tooltip title="Đăng xuất">
                <Button type="text" danger icon={<LogoutOutlined />} onClick={handleLogout} />
              </Tooltip>
            </div>
          </Header>

          <Content className="vnpt-content">
            <div className="vnpt-content-panel">
              {selectedMenu === 'dashboard' && <Dashboard />}
              {selectedMenu === 'thiet-bi' && <ThietBiList />}
              {selectedMenu === 'phieu-nhap' && <PhieuNhap />}
              {selectedMenu === 'phieu-xuat' && <PhieuXuat />}
              {selectedMenu === 'lich-su' && <LichSuGiaoDich />}
              {selectedMenu === 'phieu-thu-hoi' && <PhieuThuHoi />}
              {selectedMenu === 'bao-cao' && <BaoCao />}
              {selectedMenu === 'tai-khoan' && role === 'ADMIN' && <QuanLyTaiKhoan />}
              {selectedMenu === 'nha-cung-cap' && <NhaCungCap />}
            </div>
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

export default App;
