import React, { useState } from 'react';
import { Layout, Menu, ConfigProvider, Button } from 'antd';
import { DesktopOutlined, DatabaseOutlined, LogoutOutlined, ShopOutlined, FileAddOutlined } from '@ant-design/icons';
import viVN from 'antd/locale/vi_VN';
import Dashboard from './components/Dashboard';
import ThietBiList from './components/ThietBiList';
import NhaCungCap from './components/NhaCungCap';
import PhieuNhap from './components/PhieuNhap';
import Login from './components/Login';
import 'antd/dist/reset.css';

const { Header, Content, Sider } = Layout;

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState('dashboard');

  if (!isLoggedIn) {
    return <ConfigProvider locale={viVN}><Login onLoginSuccess={() => setIsLoggedIn(true)} /></ConfigProvider>;
  }

  return (
    <ConfigProvider locale={viVN}>
      <Layout style={{ minHeight: '100vh' }}>
        <Sider>
          <div style={{ color: 'white', padding: '20px', fontSize: '18px', fontWeight: 'bold', textAlign: 'center' }}>VNPT<br/>INVENTORY</div>
          <Menu theme="dark" mode="inline" selectedKeys={[selectedMenu]} onClick={(e) => setSelectedMenu(e.key)}
            items={[
              { key: 'dashboard', icon: <DesktopOutlined />, label: 'Tổng quan' }, 
              { key: 'thiet-bi', icon: <DatabaseOutlined />, label: 'Thiết bị' },
              { key: 'phieu-nhap', icon: <FileAddOutlined />, label: 'Phiếu Nhập Kho' },
              { key: 'nha-cung-cap', icon: <ShopOutlined />, label: 'Nhà cung cấp' }
            ]} />
        </Sider>
        <Layout>
          <Header style={{ background: '#fff', padding: '0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '20px', fontWeight: 'bold' }}>Hệ thống Quản lý Kho Thiết bị Mạng</span>
            <Button type="text" danger icon={<LogoutOutlined />} onClick={() => setIsLoggedIn(false)}>Đăng xuất</Button>
          </Header>
          <Content style={{ margin: '16px' }}>
            <div style={{ padding: 24, background: '#fff', minHeight: 360 }}>
              {selectedMenu === 'dashboard' && <Dashboard />}
              {selectedMenu === 'thiet-bi' && <ThietBiList />}
              {selectedMenu === 'phieu-nhap' && <PhieuNhap />}
              {selectedMenu === 'nha-cung-cap' && <NhaCungCap />}
            </div>
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
export default App;