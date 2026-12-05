import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Form, Input, Modal, Radio, Result, Row, Segmented, Space, Table, Tag } from 'antd';
import { DeleteOutlined, PlusOutlined, PrinterOutlined, ReloadOutlined, ThunderboltOutlined, ToolOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api/client';
import { QUAN_LY, useAuth, useNav, useNotify } from '../context';
import { DataView, KpiCard, MRow, Mono, PageHeader, StatusTag, useIsMobile } from '../components/common';
import { ScanInput } from '../components/Scanner';
import { XU_LY_TYPES, beep, fmtDate } from '../utils/format';
import { printPhieuXuLy } from '../utils/print';
import { guardClose } from '../utils/guard';

const VALID = {
  BAO_HONG: ['TRONG_KHO'],
  GUI_BAO_HANH: ['TRONG_KHO', 'HONG'],
  NHAN_BAO_HANH: ['DANG_BAO_HANH'],
  THANH_LY: ['HONG', 'TRONG_KHO'],
};

function CreateDrawer({ open, onClose, onDone, initialType }) {
  const [form] = Form.useForm();
  const [loai, setLoai] = useState(initialType || 'GUI_BAO_HANH');
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const { can } = useAuth();
  const notify = useNotify();
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ ngayXuLy: dayjs() });
    setItems([]); setResult(null); setLoai(initialType || 'GUI_BAO_HANH');
  }, [open, form, initialType]);

  const add = (d) => {
    if (!VALID[loai].includes(d.trangThai)) {
      beep(false);
      notify.err({ message: `${d.serialNumber} đang "${d.tenTrangThai}" - không phù hợp nghiệp vụ ${XU_LY_TYPES[loai].label.toLowerCase()}` });
      return false;
    }
    setItems((o) => (o.some((x) => x.id === d.id) ? o : [{ ...d, ketQua: 'TOT', ghiChu: '' }, ...o]));
    return true;
  };

  const onScan = async (serial) => {
    try {
      const d = (await api.get('/thiet-bi/tra-cuu', { params: { serial } })).data;
      if (add(d)) beep(true);
    } catch (e) { beep(false); notify.err(e); }
  };

  const quickAdd = async (trangThai, filterFn, label) => {
    try {
      const r = await api.get('/thiet-bi', { params: { trangThai, size: 200, sort: 'hanBaoHanh', dir: 'asc' } });
      const list = r.data.content.filter(filterFn || (() => true));
      if (!list.length) { notify.info(`Không có thiết bị ${label}`); return; }
      setItems((o) => {
        const ids = new Set(o.map((x) => x.id));
        return [...o, ...list.filter((x) => !ids.has(x.id)).map((x) => ({ ...x, ketQua: 'TOT', ghiChu: '' }))];
      });
      notify.ok(`Đã thêm ${list.length} thiết bị ${label}`);
    } catch (e) { notify.err(e); }
  };

  const changeType = (v) => {
    if (items.length) {
      Modal.confirm({ title: 'Đổi loại nghiệp vụ sẽ xóa danh sách thiết bị đã chọn', onOk: () => { setItems([]); setLoai(v); }, okText: 'Đồng ý', cancelText: 'Hủy' });
    } else setLoai(v);
  };

  const submit = async () => {
    let v;
    try { v = await form.validateFields(); } catch { return; }
    if (!items.length) { notify.warn('Chưa có thiết bị'); return; }
    Modal.confirm({
      title: `Xác nhận ${XU_LY_TYPES[loai].label.toLowerCase()} ${items.length} thiết bị?`, centered: true, okText: 'Lập phiếu', cancelText: 'Kiểm tra lại',
      content: XU_LY_TYPES[loai].from,
      onOk: async () => {
        setSaving(true);
        try {
          const r = await api.post('/phieu-xu-ly', { ...v, loai, ngayXuLy: v.ngayXuLy.format('YYYY-MM-DD'),
            thietBi: items.map((x) => ({ thietBiId: x.id, ketQua: x.ketQua, ghiChu: x.ghiChu })) });
          setResult(r.data); onDone();
        } catch (e) { notify.err(e); } finally { setSaving(false); }
      },
    });
  };

  const types = Object.entries(XU_LY_TYPES).filter(([k]) => k !== 'THANH_LY' || can(...QUAN_LY));
  const today = dayjs();

  return (
    <Drawer open={open} onClose={() => guardClose(!result && items.length > 0, onClose)} width={isMobile ? '100%' : 900} title="Lập phiếu xử lý thiết bị" destroyOnHidden
      footer={!result && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span><b>{items.length}</b> thiết bị</span>
        <Button type="primary" icon={<ToolOutlined />} loading={saving} onClick={submit} disabled={!items.length}>Lập phiếu</Button></div>}>
      {result ? (
        <Result status="success" title={`Đã lập phiếu ${result.maPhieu}`} subTitle={result.message} extra={[
          <Button key="p" icon={<PrinterOutlined />} onClick={async () => printPhieuXuLy((await api.get(`/phieu-xu-ly/${result.id}`)).data)}>In biên bản</Button>,
          <Button key="n" type="primary" onClick={() => { setResult(null); setItems([]); }}>Lập phiếu mới</Button>,
          <Button key="c" onClick={onClose}>Đóng</Button>]} />
      ) : (
        <>
          <Segmented block value={loai} onChange={changeType} options={types.map(([k, t]) => ({ value: k, label: t.label }))} style={{ marginBottom: 12 }} />
          <Alert type="info" showIcon style={{ marginBottom: 12 }} message={`Luồng trạng thái: ${XU_LY_TYPES[loai].from}`} />
          <Form form={form} layout="vertical" className="doc-form">
            <Row gutter={12}>
              <Col xs={12} md={6}><Form.Item name="ngayXuLy" label="Ngày" rules={[{ required: true, message: 'Chọn ngày' }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs(), 'day')} /></Form.Item></Col>
              {(loai === 'GUI_BAO_HANH' || loai === 'NHAN_BAO_HANH' || loai === 'THANH_LY') && (
                <Col xs={12} md={10}><Form.Item name="doiTac" label={loai === 'THANH_LY' ? 'Đơn vị thu mua thanh lý' : 'Hãng / trung tâm bảo hành'}
                  rules={[{ required: loai === 'GUI_BAO_HANH', message: 'Nhập đơn vị nhận bảo hành' }]}><Input /></Form.Item></Col>)}
              {(loai === 'THANH_LY' || loai === 'GUI_BAO_HANH') && (
                <Col xs={24} md={8}><Form.Item name="soBienBan" label={loai === 'THANH_LY' ? 'Số quyết định / biên bản' : 'Số biên bản giao nhận'}
                  rules={[{ required: loai === 'THANH_LY', message: 'Nhập số quyết định thanh lý' }]}><Input /></Form.Item></Col>)}
              <Col xs={24}><Form.Item name="ghiChu" label="Ghi chú"><Input /></Form.Item></Col>
            </Row>
          </Form>
          <Card size="small" className="scan-big" style={{ marginBottom: 12 }}>
            <ScanInput onScan={onScan} autoFocus={false} />
            <Space wrap style={{ marginTop: 10 }}>
              <ThunderboltOutlined style={{ color: '#d97706' }} /><span className="muted">Thêm nhanh:</span>
              {loai === 'GUI_BAO_HANH' && <Button size="small" onClick={() => quickAdd('HONG', (x) => x.hanBaoHanh && !dayjs(x.hanBaoHanh).isBefore(today, 'day'), 'hỏng còn hạn bảo hành')}>Tất cả TB hỏng còn hạn BH</Button>}
              {loai === 'NHAN_BAO_HANH' && <Button size="small" onClick={() => quickAdd('DANG_BAO_HANH', null, 'đang bảo hành')}>Tất cả TB đang bảo hành</Button>}
              {loai === 'THANH_LY' && <Button size="small" onClick={() => quickAdd('HONG', (x) => !x.hanBaoHanh || dayjs(x.hanBaoHanh).isBefore(today, 'day'), 'hỏng đã hết bảo hành')}>Tất cả TB hỏng hết hạn BH</Button>}
            </Space>
          </Card>
          <Table size="small" rowKey="id" dataSource={items} pagination={items.length > 30 ? { pageSize: 30 } : false} scroll={{ x: 760 }}
            locale={{ emptyText: 'Quét Serial hoặc dùng "Thêm nhanh"' }}
            columns={[
              { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
              { title: 'Thiết bị', render: (_, r) => r.tenModel || r.tenThietBi },
              { title: 'Hiện tại', dataIndex: 'trangThai', render: (v) => <StatusTag value={v} /> },
              { title: 'Hạn BH', dataIndex: 'hanBaoHanh', render: (v) => <span style={{ color: v && dayjs(v).isBefore(today) ? '#dc2626' : undefined }}>{fmtDate(v)}</span> },
              ...(loai === 'NHAN_BAO_HANH' ? [{ title: 'Kết quả', width: 170, render: (_, r) => (
                <Radio.Group size="small" optionType="button" buttonStyle="solid" value={r.ketQua}
                  onChange={(e) => setItems((o) => o.map((x) => (x.id === r.id ? { ...x, ketQua: e.target.value } : x)))}
                  options={[{ value: 'TOT', label: 'Đã sửa' }, { value: 'HONG', label: 'Không sửa được' }]} />) }] : []),
              { title: 'Ghi chú', width: 170, render: (_, r) => <Input size="small" value={r.ghiChu} onChange={(e) => setItems((o) => o.map((x) => (x.id === r.id ? { ...x, ghiChu: e.target.value } : x)))} /> },
              { title: '', width: 44, render: (_, r) => <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => setItems((o) => o.filter((x) => x.id !== r.id))} /> },
            ]} />
        </>
      )}
    </Drawer>
  );
}

export default function XuLy() {
  const { params } = useNav();
  const notify = useNotify();
  const isMobile = useIsMobile();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loai, setLoai] = useState('');
  const [creating, setCreating] = useState(!!params.tao);
  const [createType, setCreateType] = useState(params.loai || 'GUI_BAO_HANH');
  const [detail, setDetail] = useState(null);
  const [stats, setStats] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([api.get('/phieu-xu-ly'), api.get('/bao-cao/tong-quan')]);
      setRows(a.data);
      setStats(b.data.theoTrangThai || {});
    } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const start = (t) => { setCreateType(t); setCreating(true); };
  const filtered = rows.filter((r) => !loai || r.loai === loai);

  return (
    <div>
      <PageHeader icon={<ToolOutlined />} title="Bảo hành - Hỏng - Thanh lý" subtitle="Theo dõi thiết bị hỏng, gửi bảo hành hãng và thanh lý tài sản"
        extra={<><Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => start('GUI_BAO_HANH')}>Lập phiếu</Button></>} />
      <Row gutter={[12, 12]} style={{ marginBottom: 14 }} className="stagger">
        <Col xs={12} md={6}><KpiCard title="Hỏng - chờ xử lý" value={stats.HONG} tone="red" icon={<ToolOutlined />} onClick={() => start('GUI_BAO_HANH')} foot="Bấm để gửi bảo hành" /></Col>
        <Col xs={12} md={6}><KpiCard title="Đang bảo hành" value={stats.DANG_BAO_HANH} tone="amber" icon={<ToolOutlined />} onClick={() => start('NHAN_BAO_HANH')} foot="Bấm để nhận về" /></Col>
        <Col xs={12} md={6}><KpiCard title="Đã thanh lý" value={stats.DA_THANH_LY} tone="blue" icon={<ToolOutlined />} /></Col>
        <Col xs={12} md={6}><KpiCard title="Phiếu xử lý" value={rows.length} tone="teal" icon={<ToolOutlined />} /></Col>
      </Row>
      <Card className="toolbar seg-scroll">
        <Segmented value={loai} onChange={setLoai} options={[{ value: '', label: 'Tất cả' }, ...Object.entries(XU_LY_TYPES).map(([k, t]) => ({ value: k, label: t.label }))]} />
      </Card>
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={filtered} loading={loading} onRowClick={async (r) => { try { setDetail((await api.get(`/phieu-xu-ly/${r.id}`)).data); } catch (e) { notify.err(e); } }}
          columns={[
            { title: 'Số phiếu', dataIndex: 'maPhieu', render: (v) => <Mono>{v}</Mono> },
            { title: 'Loại', dataIndex: 'loai', render: (v) => <Tag color={XU_LY_TYPES[v]?.color}>{XU_LY_TYPES[v]?.label}</Tag> },
            { title: 'Ngày', dataIndex: 'ngayXuLy', render: fmtDate },
            { title: 'Đối tác', dataIndex: 'doiTac', ellipsis: true, render: (v) => v || '—' },
            { title: 'Số BB/QĐ', dataIndex: 'soBienBan', render: (v) => v || '—' },
            { title: 'SL', dataIndex: 'soLuong', align: 'right' },
            { title: 'Người lập', dataIndex: 'nguoiTao', render: (v) => (v || '').replace(/\s*\(.*\)$/, '') },
          ]}
          mobileRender={(r) => (<>
            <div className="m-title"><b><Mono>{r.maPhieu}</Mono></b><Tag color={XU_LY_TYPES[r.loai]?.color}>{XU_LY_TYPES[r.loai]?.label}</Tag></div>
            <MRow label="Ngày">{fmtDate(r.ngayXuLy)}</MRow><MRow label="Đối tác">{r.doiTac}</MRow><MRow label="Số lượng">{r.soLuong}</MRow></>)} />
      </Card>
      <CreateDrawer open={creating} onClose={() => setCreating(false)} onDone={load} initialType={createType} />
      <Drawer open={!!detail} onClose={() => setDetail(null)} width={isMobile ? '100%' : 760} title={detail && `${detail.tenLoai} · ${detail.maPhieu}`}
        extra={detail && <Button icon={<PrinterOutlined />} onClick={() => printPhieuXuLy(detail)}>In biên bản</Button>}>
        {detail && <>
          <Descriptions bordered size="small" column={1}>
            <Descriptions.Item label="Ngày">{fmtDate(detail.ngayXuLy)}</Descriptions.Item>
            {detail.doiTac && <Descriptions.Item label="Đối tác">{detail.doiTac}</Descriptions.Item>}
            {detail.soBienBan && <Descriptions.Item label="Số BB/QĐ">{detail.soBienBan}</Descriptions.Item>}
            <Descriptions.Item label="Người lập">{detail.nguoiTao}</Descriptions.Item>
            {detail.ghiChu && <Descriptions.Item label="Ghi chú">{detail.ghiChu}</Descriptions.Item>}
          </Descriptions>
          <div className="section-title">Thiết bị ({detail.thietBi.length})</div>
          <Table size="small" rowKey="id" dataSource={detail.thietBi} pagination={false} scroll={{ x: 560 }} columns={[
            { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
            { title: 'Thiết bị', render: (_, r) => r.tenModel || r.tenThietBi },
            { title: 'Kết quả', dataIndex: 'denTrangThai', render: (v) => <StatusTag value={v} /> },
            { title: 'Hiện tại', dataIndex: 'trangThai', render: (v) => <StatusTag value={v} /> },
          ]} />
        </>}
      </Drawer>
    </div>
  );
}
