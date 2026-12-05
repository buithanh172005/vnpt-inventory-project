import { useEffect, useState } from 'react';
import { Alert, Avatar, Button, Card, Col, Form, Input, Modal, Row, Select, Switch, Table, Tag } from 'antd';
import { EditOutlined, PlusOutlined, ReloadOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import api from '../api/client';
import { useAuth, useNotify } from '../context';
import { DataView, MRow, PageHeader } from '../components/common';
import { ROLE_LABEL, fmtDateTime } from '../utils/format';
import { guardClose } from '../utils/guard';

const ROLE_COLOR = { ADMIN: 'red', MANAGER: 'gold', WAREHOUSE: 'blue', TECHNICIAN: 'green' };
const MATRIX = [
  ['Xem thiết bị, tra cứu, nhật ký', true, true, true, true],
  ['Gửi yêu cầu cấp phát', true, true, true, true],
  ['Nhập / xuất / thu hồi / bảo hành / kiểm kê', true, true, true, false],
  ['Báo cáo nhập - xuất - tồn', true, true, true, false],
  ['Duyệt yêu cầu, hủy chứng từ, thanh lý', true, true, false, false],
  ['Quản lý danh mục (model, nhà cung cấp)', true, true, false, false],
  ['Quản lý tài khoản & phân quyền', true, false, false, false],
];

export default function TaiKhoan() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const { user } = useAuth();
  const notify = useNotify();

  const load = async () => {
    setLoading(true);
    try { setRows((await api.get('/admin/users')).data); } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const open = (r) => { setEditing(r || {}); form.resetFields(); form.setFieldsValue(r ? { ...r, matKhau: '' } : { vaiTro: 'TECHNICIAN' }); };
  const save = async (v) => {
    try {
      if (editing.id) await api.put(`/admin/users/${editing.id}`, v); else await api.post('/admin/users', v);
      notify.ok(editing.id ? 'Đã cập nhật tài khoản' : `Đã tạo tài khoản ${v.tenDangNhap}`); setEditing(null); load();
    } catch (e) { notify.err(e); }
  };
  const toggle = (r, on) => Modal.confirm({
    title: on ? `Kích hoạt lại tài khoản ${r.tenDangNhap}?` : `Vô hiệu hóa tài khoản ${r.tenDangNhap}?`,
    content: on ? 'Người dùng có thể đăng nhập trở lại.' : 'Người dùng bị đăng xuất ngay và không thể đăng nhập. Dữ liệu và lịch sử thao tác vẫn được giữ.',
    okText: on ? 'Kích hoạt' : 'Vô hiệu hóa', okButtonProps: { danger: !on }, cancelText: 'Hủy',
    onOk: async () => { try { await api.put(`/admin/users/${r.id}`, { kichHoat: on }); notify.ok(on ? 'Đã kích hoạt' : 'Đã vô hiệu hóa'); load(); } catch (e) { notify.err(e); } },
  });

  return (
    <div>
      <PageHeader icon={<TeamOutlined />} title="Tài khoản & phân quyền" subtitle={`${rows.length} tài khoản · ${rows.filter((r) => r.kichHoat).length} đang hoạt động`}
        extra={<><Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>Tạo tài khoản</Button></>} />
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={rows} loading={loading}
          columns={[
            { title: 'Người dùng', render: (_, r) => <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Avatar className="hdr-avatar" icon={<UserOutlined />} />
              <div><div style={{ fontWeight: 600 }}>{r.hoTen || r.tenDangNhap}</div><div className="muted">{r.tenDangNhap}{r.email ? ` · ${r.email}` : ''}</div></div></div> },
            { title: 'Vai trò', dataIndex: 'vaiTro', render: (v) => <Tag color={ROLE_COLOR[v]}>{ROLE_LABEL[v] || v}</Tag> },
            { title: 'Bộ phận', dataIndex: 'boPhan', render: (v) => v || '—' },
            { title: 'Điện thoại', dataIndex: 'soDienThoai', render: (v) => v || '—' },
            { title: 'Đăng nhập cuối', dataIndex: 'lanDangNhapCuoi', render: (v) => (v ? fmtDateTime(v) : <span className="muted">Chưa đăng nhập</span>) },
            { title: 'Hoạt động', dataIndex: 'kichHoat', render: (v, r) => <Switch checked={v} disabled={r.tenDangNhap === user?.tenDangNhap} onChange={(on) => toggle(r, on)} /> },
            { title: '', width: 50, render: (_, r) => <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} /> },
          ]}
          mobileRender={(r) => (<><div className="m-title"><b>{r.hoTen || r.tenDangNhap}</b><Tag color={ROLE_COLOR[r.vaiTro]}>{ROLE_LABEL[r.vaiTro]}</Tag></div>
            <MRow label="Tài khoản">{r.tenDangNhap}</MRow><MRow label="Bộ phận">{r.boPhan}</MRow>
            <MRow label="Hoạt động"><Switch size="small" checked={r.kichHoat} disabled={r.tenDangNhap === user?.tenDangNhap} onChange={(on) => toggle(r, on)} /></MRow>
            <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} style={{ marginTop: 6 }}>Sửa</Button></>)} />
      </Card>
      <Card className="panel" title="Ma trận phân quyền">
        <Table size="small" pagination={false} rowKey={(r) => r[0]} dataSource={MATRIX} scroll={{ x: 640 }}
          columns={[{ title: 'Chức năng', render: (_, r) => r[0] },
            ...['ADMIN', 'MANAGER', 'WAREHOUSE', 'TECHNICIAN'].map((k, i) => ({ title: ROLE_LABEL[k], align: 'center', render: (_, r) => (r[i + 1] ? <span style={{ color: '#16a34a', fontWeight: 700 }}>✓</span> : <span className="muted">—</span>) }))]} />
      </Card>
      <Modal open={!!editing} title={editing?.id ? `Sửa tài khoản ${editing.tenDangNhap}` : 'Tạo tài khoản'} onCancel={() => guardClose(form.isFieldsTouched(), () => setEditing(null))} onOk={() => form.submit()} okText="Lưu" cancelText="Hủy" destroyOnHidden>
        {editing?.tenDangNhap === user?.tenDangNhap && <Alert type="info" showIcon style={{ marginBottom: 12 }} message="Bạn đang sửa tài khoản của chính mình: không thể đổi vai trò hay tự vô hiệu hóa." />}
        <Form form={form} layout="vertical" onFinish={save}>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="tenDangNhap" label="Tên đăng nhập" rules={[{ required: true, message: 'Nhập tên đăng nhập' }, { pattern: /^[A-Za-z0-9._-]{3,40}$/, message: '3-40 ký tự không dấu' }]}>
              <Input disabled={!!editing?.id} /></Form.Item></Col>
            <Col span={12}><Form.Item name="hoTen" label="Họ tên" rules={[{ required: true, message: 'Nhập họ tên' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="vaiTro" label="Vai trò" rules={[{ required: true }]}>
              <Select disabled={editing?.tenDangNhap === user?.tenDangNhap} options={Object.entries(ROLE_LABEL).map(([v, l]) => ({ value: v, label: l }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="boPhan" label="Bộ phận"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="soDienThoai" label="Điện thoại"><Input /></Form.Item></Col>
            <Col span={24}><Form.Item name="matKhau" label={editing?.id ? 'Đặt lại mật khẩu (để trống nếu không đổi)' : 'Mật khẩu'}
              rules={[{ required: !editing?.id, message: 'Nhập mật khẩu' }, { pattern: /^$|^(?=.*[A-Za-z])(?=.*\d).{8,}$/, message: 'Tối thiểu 8 ký tự, gồm chữ và số' }]}><Input.Password /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}
