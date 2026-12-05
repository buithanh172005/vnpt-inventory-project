import { useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar, Badge, Button, Drawer, Dropdown, Empty, Form, Input, Layout, Menu, Modal, Popover, Segmented, Spin, Tooltip } from 'antd';
import {
  AppstoreOutlined, AuditOutlined, BarChartOutlined, BellOutlined, CheckOutlined, DashboardOutlined, DatabaseOutlined,
  ExportOutlined, FileAddOutlined, HistoryOutlined, ImportOutlined, KeyOutlined, LogoutOutlined, MenuFoldOutlined,
  MenuOutlined, MenuUnfoldOutlined, RollbackOutlined, ScanOutlined, SolutionOutlined, TagsOutlined, TeamOutlined,
  ToolOutlined, TruckOutlined, UserOutlined,
} from '@ant-design/icons';
import api from '../api/client';
import { KHO, QUAN_LY, useAuth, useNav, useNotify } from '../context';
import { ROLE_LABEL, fromNow } from '../utils/format';
import { useIsMobile } from './common';

const { Sider, Header, Content } = Layout;

/** Cau truc menu theo nghiep vu, loc theo vai tro. */
export function useMenu() {
  const { can } = useAuth();
  return useMemo(() => {
    const g = (label, children) => ({ type: 'group', label, children: children.filter(Boolean) });
    return [
      g('TỔNG QUAN', [
        { key: 'dashboard', icon: <DashboardOutlined />, label: 'Bảng điều khiển' },
        { key: 'tra-cuu', icon: <ScanOutlined />, label: 'Tra cứu nhanh (quét mã)' },
      ]),
      g('KHO THIẾT BỊ', [
        { key: 'thiet-bi', icon: <DatabaseOutlined />, label: 'Danh sách thiết bị' },
        can(...KHO) && { key: 'nhan-hang', icon: <TruckOutlined />, label: 'Nhận hàng tự động' },
        can(...KHO) && { key: 'phieu-nhap', icon: <ImportOutlined />, label: 'Phiếu nhập kho' },
        can(...KHO) && { key: 'phieu-xuat', icon: <ExportOutlined />, label: 'Xuất kho - cấp phát' },
        can(...KHO) && { key: 'phieu-thu-hoi', icon: <RollbackOutlined />, label: 'Thu hồi' },
        can(...KHO) && { key: 'xu-ly', icon: <ToolOutlined />, label: 'Bảo hành - Hỏng - Thanh lý' },
        can(...KHO) && { key: 'kiem-ke', icon: <AuditOutlined />, label: 'Kiểm kê' },
      ]),
      g('YÊU CẦU', [
        { key: 'yeu-cau', icon: <SolutionOutlined />, label: can('TECHNICIAN') ? 'Yêu cầu cấp phát của tôi' : 'Yêu cầu cấp phát' },
      ]),
      g('BÁO CÁO & DANH MỤC', [
        can(...KHO) && { key: 'bao-cao', icon: <BarChartOutlined />, label: 'Báo cáo' },
        { key: 'lich-su', icon: <HistoryOutlined />, label: 'Nhật ký giao dịch' },
        { key: 'danh-muc', icon: <TagsOutlined />, label: 'Danh mục' },
        can('ADMIN') && { key: 'tai-khoan', icon: <TeamOutlined />, label: 'Tài khoản & phân quyền' },
      ]),
    ].filter((x) => x.children.length);
  }, [can]);
}

export const PAGE_TITLES = {
  dashboard: 'Bảng điều khiển', 'tra-cuu': 'Tra cứu nhanh', 'thiet-bi': 'Danh sách thiết bị', 'phieu-nhap': 'Nhập kho',
  'phieu-xuat': 'Xuất kho - cấp phát', 'phieu-thu-hoi': 'Thu hồi thiết bị', 'xu-ly': 'Bảo hành - Hỏng - Thanh lý',
  'kiem-ke': 'Kiểm kê kho', 'yeu-cau': 'Yêu cầu cấp phát', 'bao-cao': 'Báo cáo', 'lich-su': 'Nhật ký giao dịch',
  'danh-muc': 'Danh mục', 'tai-khoan': 'Tài khoản & phân quyền',
};

const LEVEL_CLASS = { INFO: 'info', SUCCESS: 'success', WARNING: 'warning', ERROR: 'error' };

function NotificationBell() {
  const [data, setData] = useState({ items: [], chuaDoc: 0 });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('all');
  const { go } = useNav();
  const notify = useNotify();

  const load = useCallback(async (silent) => {
    if (!silent) setLoading(true);
    try {
      const r = await api.get('/thong-bao');
      setData((old) => {
        if (silent && r.data.chuaDoc > old.chuaDoc && old.items.length) {
          const newest = r.data.items.find((x) => !x.daDoc);
          if (newest) notify.notification.info({ message: newest.tieuDe, description: newest.noiDung, placement: 'bottomRight' });
        }
        return r.data;
      });
    } catch { /* bo qua khi mat mang */ } finally {
      setLoading(false);
    }
  }, [notify.notification]);

  useEffect(() => {
    load(true);
    const t = setInterval(() => load(true), 60000);
    return () => clearInterval(t);
  }, [load]);

  const markRead = async (ids) => {
    try {
      await api.post('/thong-bao/da-doc', { ids });
      load(true);
    } catch (e) { notify.err(e); }
  };

  const items = tab === 'unread' ? data.items.filter((x) => !x.daDoc) : data.items;
  const content = (
    <div className="notif-panel">
      <div className="notif-head">
        <b>Thông báo</b>
        <Segmented size="small" value={tab} onChange={setTab} options={[{ label: 'Tất cả', value: 'all' }, { label: `Chưa đọc (${data.chuaDoc})`, value: 'unread' }]} />
      </div>
      <Spin spinning={loading}>
        <div className="notif-list">
          {!items.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có thông báo" />}
          {items.map((n) => (
            <div key={n.id} className={`notif-item ${n.daDoc ? '' : 'unread'} lv-${LEVEL_CLASS[n.mucDo] || 'info'}`}
              onClick={() => { if (!n.daDoc) markRead([n.id]); if (n.lienKet) { go(n.lienKet); setOpen(false); } }}>
              <span className="notif-dot" />
              <div>
                <div className="notif-title">{n.tieuDe}</div>
                {n.noiDung && <div className="notif-body">{n.noiDung}</div>}
                <div className="notif-time">{fromNow(n.ngayTao)}</div>
              </div>
            </div>
          ))}
        </div>
      </Spin>
      {data.chuaDoc > 0 && <Button type="link" block icon={<CheckOutlined />} onClick={() => markRead([])}>Đánh dấu tất cả đã đọc</Button>}
    </div>
  );
  return (
    <Popover content={content} trigger="click" open={open} onOpenChange={(o) => { setOpen(o); if (o) load(); }}
      placement="bottomRight" arrow={false} overlayClassName="notif-popover">
      <Badge count={data.chuaDoc} size="small" offset={[-4, 4]}>
        <Button type="text" shape="circle" icon={<BellOutlined style={{ fontSize: 18 }} />} className="hdr-btn" aria-label="Thông báo" />
      </Badge>
    </Popover>
  );
}

function ChangePassword({ open, onClose }) {
  const [form] = Form.useForm();
  const notify = useNotify();
  const [saving, setSaving] = useState(false);
  const submit = async (v) => {
    setSaving(true);
    try {
      await api.put('/auth/doi-mat-khau', { matKhauCu: v.matKhauCu, matKhauMoi: v.matKhauMoi });
      notify.ok('Đã đổi mật khẩu. Lần đăng nhập sau dùng mật khẩu mới.');
      form.resetFields();
      onClose();
    } catch (e) { notify.err(e); } finally { setSaving(false); }
  };
  return (
    <Modal open={open} title="Đổi mật khẩu" onCancel={onClose} onOk={() => form.submit()} okText="Đổi mật khẩu" cancelText="Hủy" confirmLoading={saving} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item name="matKhauCu" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại' }]}><Input.Password /></Form.Item>
        <Form.Item name="matKhauMoi" label="Mật khẩu mới" rules={[{ required: true, message: 'Nhập mật khẩu mới' },
          { pattern: /^(?=.*[A-Za-z])(?=.*\d).{8,}$/, message: 'Tối thiểu 8 ký tự, gồm cả chữ và số' }]}><Input.Password /></Form.Item>
        <Form.Item name="xacNhan" label="Nhập lại mật khẩu mới" dependencies={['matKhauMoi']} rules={[{ required: true, message: 'Nhập lại mật khẩu' },
          ({ getFieldValue }) => ({ validator: (_, v) => (!v || v === getFieldValue('matKhauMoi') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu nhập lại không khớp'))) })]}>
          <Input.Password />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default function Shell({ children }) {
  const { user, logout, can } = useAuth();
  const { page, go } = useNav();
  const isMobile = useIsMobile();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('vnpt_sider') === '1');
  const [drawer, setDrawer] = useState(false);
  const [pwd, setPwd] = useState(false);
  const menu = useMenu();

  useEffect(() => { localStorage.setItem('vnpt_sider', collapsed ? '1' : '0'); }, [collapsed]);
  useEffect(() => { document.title = `${PAGE_TITLES[page] || 'VNPT Inventory'} · VNPT Inventory`; }, [page]);

  const userMenu = {
    items: [
      { key: 'info', label: <div className="um-info"><b>{user?.hoTen || user?.tenDangNhap}</b><span>{ROLE_LABEL[user?.vaiTro]}{user?.boPhan ? ` · ${user.boPhan}` : ''}</span></div>, disabled: true },
      { type: 'divider' },
      { key: 'pwd', icon: <KeyOutlined />, label: 'Đổi mật khẩu' },
      { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng xuất', danger: true },
    ],
    onClick: ({ key }) => {
      if (key === 'pwd') setPwd(true);
      if (key === 'logout') {
        Modal.confirm({ title: 'Đăng xuất khỏi hệ thống?', okText: 'Đăng xuất', cancelText: 'Ở lại', onOk: logout, centered: true });
      }
    },
  };

  const brand = (
    <div className="brand" onClick={() => go('dashboard')}>
      <div className="brand-logo"><img src="/logo-vnpt.png" alt="VNPT" /></div>
      {(!collapsed || isMobile) && (
        <div className="brand-text"><div className="brand-name">VNPT</div><div className="brand-sub">INVENTORY</div></div>
      )}
    </div>
  );

  const nav = (
    <Menu mode="inline" theme="dark" selectedKeys={[page]} items={menu} className="main-menu"
      onClick={(e) => { go(e.key); setDrawer(false); }} />
  );

  const bottomItems = [
    { key: 'dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' },
    { key: 'thiet-bi', icon: <DatabaseOutlined />, label: 'Thiết bị' },
    { key: 'tra-cuu', icon: <ScanOutlined />, label: 'Quét', center: true },
    can(...KHO) ? { key: 'phieu-xuat', icon: <FileAddOutlined />, label: 'Xuất kho' } : { key: 'yeu-cau', icon: <SolutionOutlined />, label: 'Yêu cầu' },
    { key: '__menu', icon: <AppstoreOutlined />, label: 'Menu' },
  ];

  return (
    <Layout className="app-layout">
      {!isMobile && (
        <Sider width={256} collapsedWidth={76} collapsible collapsed={collapsed} trigger={null} className="app-sider">
          {brand}
          <div className="sider-scroll">{nav}</div>
          {!collapsed && (
            <div className="sider-foot">
              <div>Hệ thống quản lý kho thiết bị viễn thông</div>
              <div className="muted-light">Phiên bản 1.0</div>
            </div>
          )}
        </Sider>
      )}
      <Layout className="app-main">
        <Header className="app-header">
          <div className="hdr-left">
            {isMobile ? (
              <>
                <Button type="text" icon={<MenuOutlined />} onClick={() => setDrawer(true)} className="hdr-btn" aria-label="Menu" />
                <div className="hdr-mobile-brand"><img src="/logo-vnpt.png" alt="" /><span>{PAGE_TITLES[page] || 'VNPT'}</span></div>
              </>
            ) : (
              <>
                <Button type="text" className="hdr-btn" icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} onClick={() => setCollapsed(!collapsed)} />
                <div className="breadcrumb"><span>VNPT Inventory</span><span className="sep">/</span><b>{PAGE_TITLES[page] || ''}</b></div>
              </>
            )}
          </div>
          <div className="hdr-right">
            {!isMobile && can(...QUAN_LY, 'WAREHOUSE') && (
              <Tooltip title="Tra cứu nhanh bằng quét mã"><Button type="text" shape="circle" icon={<ScanOutlined style={{ fontSize: 18 }} />} className="hdr-btn" onClick={() => go('tra-cuu')} /></Tooltip>
            )}
            <NotificationBell />
            <Dropdown menu={userMenu} trigger={['click']} placement="bottomRight">
              <div className="hdr-user">
                <Avatar className="hdr-avatar" icon={!user?.hoTen && <UserOutlined />}>{user?.hoTen ? user.hoTen.split(' ').slice(-1)[0][0] : null}</Avatar>
                {!isMobile && (
                  <div className="hdr-user-text"><b>{user?.hoTen || user?.tenDangNhap}</b><span>{ROLE_LABEL[user?.vaiTro]}</span></div>
                )}
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content className="app-content">
          <div key={page} className="page-enter">{children}</div>
        </Content>
      </Layout>

      {isMobile && (
        <>
          <nav className="bottom-nav">
            {bottomItems.map((b) => (
              <button key={b.key} className={`bn-item ${b.center ? 'center' : ''} ${page === b.key ? 'active' : ''}`}
                onClick={() => (b.key === '__menu' ? setDrawer(true) : go(b.key))}>
                <span className="bn-icon">{b.icon}</span>
                <span className="bn-label">{b.label}</span>
              </button>
            ))}
          </nav>
          <Drawer open={drawer} onClose={() => setDrawer(false)} placement="left" width={290} className="mobile-drawer" closable={false}>
            <div className="mobile-drawer-inner">
              {brand}
              <div className="md-user"><Avatar className="hdr-avatar" icon={<UserOutlined />} /><div><b>{user?.hoTen || user?.tenDangNhap}</b><span>{ROLE_LABEL[user?.vaiTro]}</span></div></div>
              {nav}
              <div className="md-actions">
                <Button block icon={<KeyOutlined />} onClick={() => { setDrawer(false); setPwd(true); }}>Đổi mật khẩu</Button>
                <Button block danger icon={<LogoutOutlined />} onClick={logout}>Đăng xuất</Button>
              </div>
            </div>
          </Drawer>
        </>
      )}
      <ChangePassword open={pwd} onClose={() => setPwd(false)} />
    </Layout>
  );
}
