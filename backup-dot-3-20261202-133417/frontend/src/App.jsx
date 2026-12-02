import React, { useState } from 'react';
import {
  Layout,
  Menu,
  ConfigProvider,
  Button,
  Avatar,
  Tooltip
} from 'antd';

import {
  DashboardOutlined,
  DatabaseOutlined,
  LogoutOutlined,
  ShopOutlined,
  FileAddOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
  AppstoreOutlined
} from '@ant-design/icons';

import viVN from 'antd/locale/vi_VN';

import Dashboard from './components/Dashboard';
import ThietBiList from './components/ThietBiList';
import NhaCungCap from './components/NhaCungCap';
import PhieuNhap from './components/PhieuNhap';
import Login from './components/Login';

import 'antd/dist/reset.css';

const { Header, Content, Sider } = Layout;

const pageTitles = {
  dashboard: 'Tổng quan hệ thống',
  'thiet-bi': 'Quản lý thiết bị',
  'phieu-nhap': 'Quản lý phiếu nhập kho',
  'nha-cung-cap': 'Quản lý nhà cung cấp'
};

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = () => {
    setIsLoggedIn(false);
    setSelectedMenu('dashboard');
  };

  const menuItems = [
    {
      type: 'group',
      label: 'TỔNG QUAN',
      children: [
        {
          key: 'dashboard',
          icon: <DashboardOutlined />,
          label: 'Bảng điều khiển'
        }
      ]
    },
    {
      type: 'group',
      label: 'QUẢN LÝ KHO',
      children: [
        {
          key: 'thiet-bi',
          icon: <DatabaseOutlined />,
          label: 'Danh sách thiết bị'
        },
        {
          key: 'phieu-nhap',
          icon: <FileAddOutlined />,
          label: 'Phiếu nhập kho'
        }
      ]
    },
    {
      type: 'group',
      label: 'DANH MỤC',
      children: [
        {
          key: 'nha-cung-cap',
          icon: <ShopOutlined />,
          label: 'Nhà cung cấp'
        }
      ]
    }
  ];

  if (!isLoggedIn) {
    return (
      <ConfigProvider locale={viVN}>
        <Login onLoginSuccess={() => setIsLoggedIn(true)} />
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        token: {
          colorPrimary: '#1677ff',
          borderRadius: 8,
          fontFamily: 'Inter, Arial, sans-serif',
          colorBgLayout: '#f5f8fc'
        },
        components: {
          Menu: {
            darkItemBg: '#102a43',
            darkItemSelectedBg: '#1677ff',
            darkItemHoverBg: 'rgba(255,255,255,0.08)',
            itemBorderRadius: 8
          },
          Table: {
            headerBg: '#f5f8fc',
            headerColor: '#475569',
            borderColor: '#edf1f6'
          },
          Card: {
            borderRadiusLG: 12
          }
        }
      }}
    >
      <Layout className="vnpt-app-layout">

        {/* SIDEBAR */}
        <Sider
          className="vnpt-sidebar"
          width={255}
          collapsedWidth={76}
          collapsible
          collapsed={collapsed}
          trigger={null}
          breakpoint="lg"
          onBreakpoint={(broken) => setCollapsed(broken)}
        >
          <div className="vnpt-brand">
            <div className="vnpt-brand-icon">
              <DatabaseOutlined />
            </div>

            {!collapsed && (
              <div className="vnpt-brand-text">
                <div className="vnpt-brand-name">VNPT</div>
                <div className="vnpt-brand-subtitle">INVENTORY</div>
              </div>
            )}
          </div>

          <div className="vnpt-sidebar-divider" />

          <div className="vnpt-menu-caption">
            {!collapsed && 'MENU CHÍNH'}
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
              <div className="vnpt-sidebar-footer-icon">
                <AppstoreOutlined />
              </div>
              <div>
                <div className="vnpt-footer-title">
                  VNPT INVENTORY
                </div>
                <div className="vnpt-footer-subtitle">
                  Hệ thống quản lý kho
                </div>
              </div>
            </div>
          )}
        </Sider>

        {/* MAIN LAYOUT */}
        <Layout className="vnpt-main-layout">

          {/* HEADER */}
          <Header className="vnpt-header">

            <div className="vnpt-header-left">
              <Tooltip title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}>
                <Button
                  type="text"
                  className="vnpt-collapse-button"
                  icon={
                    collapsed
                      ? <MenuUnfoldOutlined />
                      : <MenuFoldOutlined />
                  }
                  onClick={() => setCollapsed(!collapsed)}
                />
              </Tooltip>

              <div className="vnpt-breadcrumb">
                <span>VNPT INVENTORY</span>
                <span className="vnpt-breadcrumb-separator">/</span>
                <strong>{pageTitles[selectedMenu]}</strong>
              </div>
            </div>

            <div className="vnpt-header-right">
              <div className="vnpt-system-status">
                <span className="vnpt-status-dot" />
                Hệ thống quản lý kho
              </div>

              <div className="vnpt-header-divider" />

              <div className="vnpt-user-info">
                <Avatar
                  icon={<UserOutlined />}
                  className="vnpt-user-avatar"
                />

                <div className="vnpt-user-text">
                  <div className="vnpt-user-name">
                    Tài khoản quản trị
                  </div>
                  <div className="vnpt-user-role">
                    VNPT INVENTORY
                  </div>
                </div>
              </div>

              <Tooltip title="Đăng xuất">
                <Button
                  type="text"
                  danger
                  icon={<LogoutOutlined />}
                  onClick={handleLogout}
                  className="vnpt-logout-button"
                />
              </Tooltip>
            </div>
          </Header>

          {/* CONTENT */}
          <Content className="vnpt-content">

            <div className="vnpt-page-heading">
              <div>
                <div className="vnpt-page-title">
                  {pageTitles[selectedMenu]}
                </div>

                <div className="vnpt-page-description">
                  Hệ thống quản lý kho thiết bị mạng VNPT
                </div>
              </div>
            </div>

            <div className="vnpt-content-panel">
              {selectedMenu === 'dashboard' && <Dashboard />}

              {selectedMenu === 'thiet-bi' && <ThietBiList />}

              {selectedMenu === 'phieu-nhap' && <PhieuNhap />}

              {selectedMenu === 'nha-cung-cap' && <NhaCungCap />}
            </div>

            <footer className="vnpt-page-footer">
              VNPT INVENTORY © {new Date().getFullYear()}
              {' '} - Hệ thống quản lý kho thiết bị mạng
            </footer>

          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

export default App;