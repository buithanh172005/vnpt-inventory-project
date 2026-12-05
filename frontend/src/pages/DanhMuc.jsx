import { useEffect, useState } from 'react';
import { Button, Card, Col, Form, Input, InputNumber, Modal, Popconfirm, Row, Space, Switch, Tabs, Tag, Tooltip } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, TagsOutlined } from '@ant-design/icons';
import api from '../api/client';
import { QUAN_LY, useAuth, useNotify } from '../context';
import { DataView, MRow, Mono, PageHeader } from '../components/common';
import { fmtMoney, fmtNum } from '../utils/format';
import { guardClose } from '../utils/guard';
import { match } from '../utils/search';

const money = { formatter: (v) => `${v ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.'), parser: (v) => v.replace(/\./g, '') };

function Models() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const { can } = useAuth();
  const notify = useNotify();
  const canEdit = can(...QUAN_LY);

  const load = async () => {
    setLoading(true);
    try { setRows((await api.get('/model-thiet-bi')).data); } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const open = (r) => {
    setEditing(r || {});
    form.resetFields();
    form.setFieldsValue(r ? { ...r, donGia: r.donGia != null ? Number(r.donGia) : null } : { soThangBaoHanh: 12, tonToiThieu: 10, donViTinh: 'Chiếc', kichHoat: true });
  };
  const save = async (v) => {
    try {
      if (editing.id) await api.put(`/model-thiet-bi/${editing.id}`, v); else await api.post('/model-thiet-bi', v);
      notify.ok(editing.id ? 'Đã cập nhật model' : 'Đã thêm model mới');
      setEditing(null); load();
    } catch (e) { notify.err(e); }
  };
  const del = async (r) => { try { notify.ok((await api.delete(`/model-thiet-bi/${r.id}`)).data.message); load(); } catch (e) { notify.err(e); } };

  const filtered = rows.filter((r) => match(q, r.maModel, r.tenModel, r.loaiThietBi, r.hangSanXuat));
  const level = (r) => (r.tonToiThieu > 0 && r.tonKho < r.tonToiThieu ? <Tag color="red">Dưới định mức</Tag> : r.tonToiThieu > 0 && r.tonKho < r.tonToiThieu * 1.3 ? <Tag color="orange">Sắp thiếu</Tag> : <Tag color="green">Đủ</Tag>);

  return (
    <>
      <Card className="toolbar"><Row gutter={10}>
        <Col flex="auto"><Input allowClear prefix={<SearchOutlined />} placeholder="Mã, tên model, loại, hãng..." value={q} onChange={(e) => setQ(e.target.value)} /></Col>
        <Col><Space><Button icon={<ReloadOutlined />} onClick={load} />{canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>Thêm model</Button>}</Space></Col>
      </Row></Card>
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={filtered} loading={loading}
          columns={[
            { title: 'Mã model', dataIndex: 'maModel', render: (v) => <Mono>{v}</Mono> },
            { title: 'Tên model', dataIndex: 'tenModel', render: (v, r) => <div><div>{v}</div><div className="muted">{r.moTa}</div></div> },
            { title: 'Loại', dataIndex: 'loaiThietBi' },
            { title: 'Hãng', dataIndex: 'hangSanXuat' },
            { title: 'Bảo hành', dataIndex: 'soThangBaoHanh', align: 'right', render: (v) => (v ? `${v} tháng` : '—') },
            { title: 'Đơn giá', dataIndex: 'donGia', align: 'right', render: fmtMoney },
            { title: 'Tồn / định mức', align: 'right', render: (_, r) => <span><b>{fmtNum(r.tonKho)}</b> / {r.tonToiThieu ?? 0}</span> },
            { title: 'Mức tồn', render: (_, r) => level(r) },
            { title: 'Sử dụng', dataIndex: 'kichHoat', render: (v) => (v ? <Tag color="blue">Đang dùng</Tag> : <Tag>Ngừng</Tag>) },
            ...(canEdit ? [{ title: '', width: 90, render: (_, r) => <Space>
              <Tooltip title="Sửa"><Button size="small" icon={<EditOutlined />} onClick={() => open(r)} /></Tooltip>
              <Popconfirm title="Xóa model này?" description="Chỉ xóa được khi chưa có thiết bị sử dụng." onConfirm={() => del(r)} okText="Xóa" cancelText="Hủy">
                <Button size="small" danger icon={<DeleteOutlined />} /></Popconfirm></Space> }] : []),
          ]}
          mobileRender={(r) => (<>
            <div className="m-title"><b>{r.tenModel}</b>{level(r)}</div>
            <MRow label="Mã">{r.maModel}</MRow><MRow label="Bảo hành">{r.soThangBaoHanh} tháng</MRow>
            <MRow label="Tồn / định mức"><b>{r.tonKho}</b> / {r.tonToiThieu}</MRow>
            {canEdit && <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} style={{ marginTop: 6 }}>Sửa</Button>}</>)} />
      </Card>
      <Modal open={!!editing} title={editing?.id ? 'Cập nhật model' : 'Thêm model thiết bị'} onCancel={() => guardClose(form.isFieldsTouched(), () => setEditing(null))} onOk={() => form.submit()} okText="Lưu" cancelText="Hủy" width={640} destroyOnHidden>
        <Form form={form} layout="vertical" onFinish={save}>
          <Row gutter={12}>
            <Col xs={24} md={10}><Form.Item name="maModel" label="Mã model" rules={[{ required: true, message: 'Nhập mã' }]}><Input placeholder="ONT-F670L" /></Form.Item></Col>
            <Col xs={24} md={14}><Form.Item name="tenModel" label="Tên model" rules={[{ required: true, message: 'Nhập tên' }]}><Input placeholder="ONT GPON ZTE F670L" /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="loaiThietBi" label="Loại thiết bị" rules={[{ required: true, message: 'Nhập loại' }]}><Input placeholder="ONT" /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="hangSanXuat" label="Hãng"><Input /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="donViTinh" label="Đơn vị tính"><Input /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="soThangBaoHanh" label="Bảo hành (tháng)" tooltip="Dùng để tự tính hạn bảo hành khi nhập kho"><InputNumber min={0} max={120} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="tonToiThieu" label="Tồn tối thiểu" tooltip="Dưới mức này hệ thống tự cảnh báo"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="donGia" label="Đơn giá (VNĐ)"><InputNumber min={0} step={1000} style={{ width: '100%' }} {...money} /></Form.Item></Col>
            <Col xs={24}><Form.Item name="moTa" label="Mô tả"><Input /></Form.Item></Col>
            <Col xs={24}><Form.Item name="kichHoat" label="Đang sử dụng" valuePropName="checked"><Switch /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
}

function Suppliers() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();
  const { can } = useAuth();
  const notify = useNotify();
  const canEdit = can(...QUAN_LY);
  const load = async () => {
    setLoading(true);
    try { setRows((await api.get('/nha-cung-cap')).data); } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  const open = (r) => { setEditing(r || {}); form.resetFields(); form.setFieldsValue(r || {}); };
  const save = async (v) => {
    try {
      if (editing.id) await api.put(`/nha-cung-cap/${editing.id}`, v); else await api.post('/nha-cung-cap', v);
      notify.ok(editing.id ? 'Đã cập nhật nhà cung cấp' : 'Đã thêm nhà cung cấp'); setEditing(null); load();
    } catch (e) { notify.err(e); }
  };
  const del = async (r) => { try { notify.ok((await api.delete(`/nha-cung-cap/${r.id}`)).data.message); load(); } catch (e) { notify.err(e); } };
  return (
    <>
      {canEdit && <div style={{ textAlign: 'right', marginBottom: 12 }}><Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>Thêm nhà cung cấp</Button></div>}
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={rows} loading={loading}
          columns={[
            { title: 'Tên nhà cung cấp', dataIndex: 'tenNcc', render: (v, r) => <div><b style={{ fontWeight: 600 }}>{v}</b><div className="muted">MST: {r.maSoThue || '—'}</div></div> },
            { title: 'Người liên hệ', dataIndex: 'nguoiLienHe' },
            { title: 'Điện thoại', dataIndex: 'soDienThoai' },
            { title: 'Email', dataIndex: 'email' },
            { title: 'Địa chỉ', dataIndex: 'diaChi', ellipsis: true },
            ...(canEdit ? [{ title: '', width: 90, render: (_, r) => <Space>
              <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} />
              <Popconfirm title="Xóa nhà cung cấp?" description="Không xóa được nếu đã có phiếu nhập liên quan." onConfirm={() => del(r)} okText="Xóa" cancelText="Hủy">
                <Button size="small" danger icon={<DeleteOutlined />} /></Popconfirm></Space> }] : []),
          ]}
          mobileRender={(r) => (<><div className="m-title"><b>{r.tenNcc}</b></div><MRow label="Liên hệ">{r.nguoiLienHe}</MRow>
            <MRow label="Điện thoại">{r.soDienThoai ? <a href={`tel:${r.soDienThoai.replace(/\s/g, '')}`}>{r.soDienThoai}</a> : null}</MRow><MRow label="Email">{r.email}</MRow>
            {canEdit && <Button size="small" icon={<EditOutlined />} onClick={() => open(r)} style={{ marginTop: 6 }}>Sửa</Button>}</>)} />
      </Card>
      <Modal open={!!editing} title={editing?.id ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp'} onCancel={() => guardClose(form.isFieldsTouched(), () => setEditing(null))} onOk={() => form.submit()} okText="Lưu" cancelText="Hủy" destroyOnHidden>
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="tenNcc" label="Tên nhà cung cấp" rules={[{ required: true, whitespace: true, message: 'Nhập tên' }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="maSoThue" label="Mã số thuế" rules={[{ pattern: /^\d{10}(-\d{3})?$/, message: '10 số hoặc 10 số-3 số' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="nguoiLienHe" label="Người liên hệ"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="soDienThoai" label="Điện thoại" rules={[{ pattern: /^[0-9 +().-]{8,20}$/, message: 'Số điện thoại không hợp lệ' }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="email" label="Email" rules={[{ type: 'email', message: 'Email không hợp lệ' }]}><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="diaChi" label="Địa chỉ"><Input /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}

export default function DanhMuc() {
  return (
    <div>
      <PageHeader icon={<TagsOutlined />} title="Danh mục" subtitle="Khai báo một lần - dùng tự động cho nhập kho, cảnh báo tồn kho và tính hạn bảo hành" />
      <Tabs items={[{ key: 'm', label: 'Model thiết bị', children: <Models /> }, { key: 'n', label: 'Nhà cung cấp', children: <Suppliers /> }]} />
    </div>
  );
}
