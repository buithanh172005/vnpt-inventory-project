import { useEffect, useState } from 'react';
import { AutoComplete, Button, Card, Col, DatePicker, Descriptions, Drawer, Form, Input, Modal, Radio, Result, Row, Space, Table, Tag } from 'antd';
import { DeleteOutlined, PlusOutlined, PrinterOutlined, ReloadOutlined, RollbackOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api/client';
import { useNav, useNotify } from '../context';
import { DataView, MRow, Mono, PageHeader, StatusTag, useIsMobile } from '../components/common';
import { ScanInput } from '../components/Scanner';
import { beep, fmtDate } from '../utils/format';
import { printPhieuThuHoi } from '../utils/print';
import { guardClose } from '../utils/guard';
import { match } from '../utils/search';

function CreateDrawer({ open, onClose, onDone }) {
  const [form] = Form.useForm();
  const [items, setItems] = useState([]);
  const [goiY, setGoiY] = useState({ lyDoThuHoi: [] });
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const notify = useNotify();
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ ngayThuHoi: dayjs() });
    setItems([]); setResult(null);
    api.get('/danh-muc/goi-y').then((r) => setGoiY(r.data)).catch(() => {});
  }, [open, form]);

  const onScan = async (serial) => {
    try {
      const d = (await api.get('/thiet-bi/tra-cuu', { params: { serial } })).data;
      if (d.trangThai !== 'DA_CAP_PHAT') {
        beep(false);
        notify.err({ message: `${serial} đang "${d.tenTrangThai}" - chỉ thu hồi thiết bị đã cấp phát` });
        return;
      }
      setItems((old) => {
        if (old.some((x) => x.id === d.id)) { beep(false); return old; }
        beep(true);
        if (!old.length && !form.getFieldValue('nguoiTra')) form.setFieldsValue({ nguoiTra: d.nguoiDangGiu, boPhan: d.donViSuDung });
        return [{ ...d, tinhTrang: 'TOT', ghiChu: '' }, ...old];
      });
    } catch (e) { beep(false); notify.err(e); }
  };

  const setRow = (id, patch) => setItems((o) => o.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const otherHolders = [...new Set(items.map((x) => x.nguoiDangGiu))];

  const submit = async () => {
    let v;
    try { v = await form.validateFields(); } catch { return; }
    if (!items.length) { notify.warn('Chưa có thiết bị'); return; }
    const hong = items.filter((x) => x.tinhTrang === 'HONG').length;
    Modal.confirm({
      title: `Xác nhận thu hồi ${items.length} thiết bị?`, centered: true, okText: 'Lập phiếu thu hồi', cancelText: 'Kiểm tra lại',
      content: hong ? `${hong} thiết bị hỏng sẽ chuyển sang "Hỏng - chờ xử lý", còn lại về kho để tái sử dụng.` : 'Toàn bộ thiết bị về kho để tái sử dụng.',
      onOk: async () => {
        setSaving(true);
        try {
          const r = await api.post('/phieu-thu-hoi', { ...v, ngayThuHoi: v.ngayThuHoi.format('YYYY-MM-DD'),
            thietBi: items.map((x) => ({ thietBiId: x.id, tinhTrang: x.tinhTrang, ghiChu: x.ghiChu })) });
          setResult(r.data); onDone();
        } catch (e) { notify.err(e); } finally { setSaving(false); }
      },
    });
  };

  return (
    <Drawer open={open} onClose={() => guardClose(!result && items.length > 0, onClose)} width={isMobile ? '100%' : 900} title="Lập phiếu thu hồi thiết bị" destroyOnHidden
      footer={!result && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span><b>{items.length}</b> thiết bị · <Tag color="red">{items.filter((x) => x.tinhTrang === 'HONG').length} hỏng</Tag></span>
        <Button type="primary" icon={<RollbackOutlined />} loading={saving} onClick={submit} disabled={!items.length}>Thu hồi</Button></div>}>
      {result ? (
        <Result status="success" title={`Đã lập phiếu ${result.maPhieu}`} subTitle={result.message} extra={[
          <Button key="p" icon={<PrinterOutlined />} onClick={async () => printPhieuThuHoi((await api.get(`/phieu-thu-hoi/${result.id}`)).data)}>In biên bản</Button>,
          <Button key="n" type="primary" onClick={() => { setResult(null); setItems([]); form.resetFields(); form.setFieldsValue({ ngayThuHoi: dayjs() }); }}>Lập phiếu mới</Button>,
          <Button key="c" onClick={onClose}>Đóng</Button>]} />
      ) : (
        <>
          <Card size="small" className="scan-big" style={{ marginBottom: 12 }}>
            <ScanInput onScan={onScan} placeholder="Quét Serial thiết bị khách hàng / nhân viên trả về" autoFocus={!isMobile} />
          </Card>
          <Form form={form} layout="vertical" className="doc-form">
            <Row gutter={12}>
              <Col xs={12} md={6}><Form.Item name="ngayThuHoi" label="Ngày thu hồi" rules={[{ required: true, message: 'Chọn ngày' }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs(), 'day')} /></Form.Item></Col>
              <Col xs={12} md={9}><Form.Item name="nguoiTra" label="Người trả" tooltip="Tự điền theo người đang giữ thiết bị đầu tiên"><Input /></Form.Item></Col>
              <Col xs={24} md={9}><Form.Item name="boPhan" label="Bộ phận"><Input /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="lyDo" label="Lý do thu hồi" rules={[{ required: true, message: 'Chọn lý do' }]}>
                <AutoComplete options={(goiY.lyDoThuHoi || []).map((x) => ({ value: x }))} placeholder="Khách hàng hủy dịch vụ" /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="ghiChu" label="Ghi chú"><Input /></Form.Item></Col>
            </Row>
          </Form>
          {otherHolders.length > 1 && <div className="summary-strip">Lưu ý: thiết bị đang thuộc {otherHolders.length} người giữ khác nhau ({otherHolders.join(', ')})</div>}
          <Table size="small" rowKey="id" dataSource={items} pagination={false} scroll={{ x: 760 }} locale={{ emptyText: 'Quét Serial để thêm thiết bị thu hồi' }}
            columns={[
              { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
              { title: 'Thiết bị', render: (_, r) => r.tenModel || r.tenThietBi },
              { title: 'Người đang giữ', dataIndex: 'nguoiDangGiu' },
              { title: 'Tình trạng', width: 150, render: (_, r) => (
                <Radio.Group size="small" optionType="button" buttonStyle="solid" value={r.tinhTrang} onChange={(e) => setRow(r.id, { tinhTrang: e.target.value })}
                  options={[{ value: 'TOT', label: 'Tốt' }, { value: 'HONG', label: 'Hỏng' }]} />) },
              { title: 'Mô tả lỗi', width: 180, render: (_, r) => <Input size="small" disabled={r.tinhTrang !== 'HONG'} placeholder="VD: mất tín hiệu PON" value={r.ghiChu} onChange={(e) => setRow(r.id, { ghiChu: e.target.value })} /> },
              { title: '', width: 44, render: (_, r) => <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => setItems((o) => o.filter((x) => x.id !== r.id))} /> },
            ]} />
        </>
      )}
    </Drawer>
  );
}

export default function PhieuThuHoi() {
  const { params } = useNav();
  const notify = useNotify();
  const isMobile = useIsMobile();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(!!params.tao);
  const [detail, setDetail] = useState(null);
  const [q, setQ] = useState('');

  const load = async () => {
    setLoading(true);
    try { setRows((await api.get('/phieu-thu-hoi')).data); } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  const open = async (r) => { try { setDetail((await api.get(`/phieu-thu-hoi/${r.id}`)).data); } catch (e) { notify.err(e); } };

  const filtered = rows.filter((r) => match(q, r.maPhieu, r.nguoiTra, r.boPhan, r.lyDo));

  return (
    <div>
      <PageHeader icon={<RollbackOutlined />} title="Thu hồi thiết bị" subtitle="Thu hồi thiết bị từ khách hàng / nhân viên, phân loại tốt - hỏng ngay khi nhận"
        extra={<><Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Lập phiếu thu hồi</Button></>} />
      <Card className="toolbar"><Input allowClear prefix={<SearchOutlined />} placeholder="Số phiếu, người trả, bộ phận, lý do..." value={q} onChange={(e) => setQ(e.target.value)} /></Card>
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={filtered} loading={loading} onRowClick={open}
          columns={[
            { title: 'Số phiếu', dataIndex: 'maPhieu', render: (v) => <Mono>{v}</Mono> },
            { title: 'Ngày', dataIndex: 'ngayThuHoi', render: fmtDate },
            { title: 'Người trả', dataIndex: 'nguoiTra' },
            { title: 'Bộ phận', dataIndex: 'boPhan', ellipsis: true },
            { title: 'Lý do', dataIndex: 'lyDo', ellipsis: true },
            { title: 'SL', dataIndex: 'soLuong', align: 'right' },
            { title: 'Hỏng', dataIndex: 'soLuongHong', align: 'right', render: (v) => (v ? <Tag color="red">{v}</Tag> : 0) },
            { title: 'Người tiếp nhận', dataIndex: 'nguoiTiepNhan', render: (v) => (v || '').replace(/\s*\(.*\)$/, '') },
          ]}
          mobileRender={(r) => (<>
            <div className="m-title"><b><Mono>{r.maPhieu}</Mono></b>{r.soLuongHong ? <Tag color="red">{r.soLuongHong} hỏng</Tag> : null}</div>
            <MRow label="Ngày">{fmtDate(r.ngayThuHoi)}</MRow><MRow label="Người trả">{r.nguoiTra}</MRow>
            <MRow label="Lý do">{r.lyDo}</MRow><MRow label="Số lượng">{r.soLuong}</MRow></>)} />
      </Card>
      <CreateDrawer open={creating} onClose={() => setCreating(false)} onDone={load} />
      <Drawer open={!!detail} onClose={() => setDetail(null)} width={isMobile ? '100%' : 760} title={detail && `Phiếu thu hồi ${detail.maPhieu}`}
        extra={detail && <Button icon={<PrinterOutlined />} onClick={() => printPhieuThuHoi(detail)}>In biên bản</Button>}>
        {detail && <>
          <Descriptions bordered size="small" column={isMobile ? 1 : 2}>
            <Descriptions.Item label="Ngày">{fmtDate(detail.ngayThuHoi)}</Descriptions.Item>
            <Descriptions.Item label="Người trả">{detail.nguoiTra}</Descriptions.Item>
            <Descriptions.Item label="Bộ phận">{detail.boPhan || '—'}</Descriptions.Item>
            <Descriptions.Item label="Lý do">{detail.lyDo || '—'}</Descriptions.Item>
            <Descriptions.Item label="Tiếp nhận">{detail.nguoiTiepNhan}</Descriptions.Item>
            <Descriptions.Item label="Ghi chú">{detail.ghiChu || '—'}</Descriptions.Item>
          </Descriptions>
          <div className="section-title">Thiết bị</div>
          <Table size="small" rowKey="id" dataSource={detail.thietBi} pagination={false} scroll={{ x: 560 }} columns={[
            { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
            { title: 'Thiết bị', render: (_, r) => r.tenModel || r.tenThietBi },
            { title: 'Khi thu hồi', dataIndex: 'tinhTrangThuHoi', render: (v, r) => (v === 'HONG' ? <Space direction="vertical" size={0}><Tag color="red">Hỏng</Tag><span className="muted">{r.ghiChuThuHoi}</span></Space> : <Tag color="green">Tốt</Tag>) },
            { title: 'Hiện tại', dataIndex: 'trangThai', render: (v) => <StatusTag value={v} /> },
          ]} />
        </>}
      </Drawer>
    </div>
  );
}
