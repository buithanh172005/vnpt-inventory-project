import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Descriptions, Drawer, Empty, Form, Input, InputNumber, Modal, Progress, Row, Select, Space, Switch, Table, Tabs, Tag, Tooltip } from 'antd';
import {
  ApiOutlined, CheckCircleOutlined, CloseCircleOutlined, ExclamationCircleOutlined, InboxOutlined, PrinterOutlined,
  ReloadOutlined, RobotOutlined, SettingOutlined, ThunderboltOutlined, TruckOutlined, WarningOutlined,
} from '@ant-design/icons';
import api from '../api/client';
import { QUAN_LY, useAuth, useNav, useNotify } from '../context';
import { DataView, MRow, Mono, PageHeader, useIsMobile } from '../components/common';
import { ScanInput } from '../components/Scanner';
import { beep, fmtDate, fmtDateTime, fmtNum } from '../utils/format';
import { match } from '../utils/search';

export const LO_STATUS = {
  CHO_NHAN: { label: 'Chờ hàng đến', color: 'default' },
  DANG_NHAN: { label: 'Đang nhận', color: 'processing' },
  DA_NHAP: { label: 'Đã nhập kho', color: 'green' },
  CO_NGOAI_LE: { label: 'Có ngoại lệ', color: 'orange' },
  DA_HUY: { label: 'Đã hủy', color: 'red' },
};
const THUNG_STATUS = {
  CHO_NHAN: { label: 'Chờ nhận', color: 'default' },
  DA_NHAN: { label: 'Đã nhận', color: 'green' },
  THIEU: { label: 'Thiếu', color: 'red' },
};
const NL_TYPE = {
  THIEU: { label: 'Thiếu thùng', color: 'red' },
  TRUNG_SERIAL: { label: 'Serial trùng / lỗi', color: 'volcano' },
  MODEL_LA: { label: 'Model chưa khai báo', color: 'gold' },
};
const HUONG = {
  NHAP_THEO_MODEL: 'Nhập theo model đã chọn',
  TRA_NHA_CUNG_CAP: 'Trả lại nhà cung cấp',
  LOAI_BO: 'Loại bỏ serial khỏi lô',
  XAC_NHAN_THIEU: 'Xác nhận thiếu, đề nghị NCC giao bù',
  DA_TIM_THAY: 'Thùng đến muộn - đã nhập bổ sung',
  HUY_LO: 'Hủy cả lô',
};
const CACH_NHAN = { QUET_TAY: 'Quét tay', CONG_TU_DONG: 'Cổng tự động' };

const LoTag = ({ v }) => <Tag color={LO_STATUS[v]?.color}>{LO_STATUS[v]?.label || v}</Tag>;

/** In tem thung (QR ma thung) - dung khi tem nha may bi rach / mat. */
async function inTemThung(lo, thung) {
  const QR = await import('qrcode');
  const items = await Promise.all(thung.map(async (t) => ({ ...t, qr: await QR.toDataURL(t.maThung, { margin: 1, width: 180 }) })));
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<html><head><title>Tem thùng ${lo.maLo}</title><style>
    body{font-family:Arial;margin:0;padding:10mm;display:flex;flex-wrap:wrap;gap:6mm}
    .l{width:90mm;border:1px solid #333;border-radius:3mm;padding:4mm;display:flex;gap:4mm;page-break-inside:avoid}
    .l img{width:30mm;height:30mm}.l b{font-size:14pt;display:block;margin-bottom:2mm}.l div{font-size:9pt;line-height:1.5}
  </style></head><body>${items.map((t) => `<div class="l"><img src="${t.qr}"/><div><b>${t.maThung}</b>Lô: ${lo.maLo}<br/>Model: ${t.maModel || '—'}<br/>SL: ${t.soLuong} thiết bị<br/>${lo.tenNhaCungCap || ''}</div></div>`).join('')}
  <script>setTimeout(()=>print(),300)</script></body></html>`);
  w.document.close();
}

function LoDetail({ id, onClose, onChanged }) {
  const [d, setD] = useState(null);
  const notify = useNotify();
  const isMobile = useIsMobile();
  const { go } = useNav();
  const { can } = useAuth();

  const load = useCallback(async () => {
    try { setD((await api.get(`/lo-hang/${id}`)).data); } catch (e) { notify.err(e); }
  }, [id, notify]);
  useEffect(() => { setD(null); if (id) load(); }, [id, load]);

  if (!id) return null;
  const choNhan = (d?.thung || []).filter((t) => t.trangThai === 'CHO_NHAN').length;
  const daXong = d && ['DA_NHAP', 'CO_NGOAI_LE', 'DA_HUY'].includes(d.trangThai) && d.maPhieuNhap !== undefined;
  const chot = () => Modal.confirm({
    title: `Chốt lô ${d.maLo}?`, centered: true, okText: 'Chốt và nhập kho', cancelText: 'Chờ thêm',
    content: choNhan
      ? `Còn ${choNhan} thùng chưa đến. Hệ thống sẽ nhập phần đã nhận và ghi ngoại lệ THIẾU cho các thùng còn lại. Nếu thùng đến sau, chỉ cần quét mã - hệ thống tự lập phiếu nhập bổ sung.`
      : 'Hệ thống sẽ lập phiếu nhập cho toàn bộ thiết bị đã nhận.',
    onOk: async () => { try { notify.ok((await api.post(`/lo-hang/${id}/chot`)).data.message); load(); onChanged(); } catch (e) { notify.err(e); } },
  });
  const huy = () => {
    let lyDo = '';
    Modal.confirm({
      title: `Hủy lô ${d.maLo}?`, centered: true, okText: 'Hủy lô', okButtonProps: { danger: true }, cancelText: 'Không',
      content: <Input.TextArea rows={2} placeholder="Lý do hủy (VD: NCC hủy đơn giao)" onChange={(e) => { lyDo = e.target.value; }} />,
      onOk: async () => { try { notify.ok((await api.post(`/lo-hang/${id}/huy`, { lyDo })).data.message); load(); onChanged(); } catch (e) { notify.err(e); throw e; } },
    });
  };

  return (
    <Drawer open={!!id} onClose={onClose} width={isMobile ? '100%' : 940} loading={!d} destroyOnHidden
      title={d ? <span>Lô hàng <Mono>{d.maLo}</Mono> <LoTag v={d.trangThai} /></span> : 'Lô hàng'}
      extra={d && <Space wrap>
        <Button icon={<PrinterOutlined />} onClick={() => inTemThung(d, d.thung)}>In lại tem thùng</Button>
        {!d.maPhieuNhap && d.trangThai !== 'DA_HUY' && d.trangThai !== 'CO_NGOAI_LE' && <Button type="primary" icon={<CheckCircleOutlined />} onClick={chot}>Chốt lô</Button>}
        {d.trangThai === 'CHO_NHAN' && can(...QUAN_LY) && <Button danger onClick={huy}>Hủy lô</Button>}
      </Space>}>
      {d && (
        <div className="fade-in">
          <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 12 }}>
            <Col xs={24} md={6} style={{ textAlign: 'center' }}>
              <Progress type="circle" size={110} percent={Math.round((d.thungDaNhan / Math.max(1, d.tongThung)) * 100)}
                status={d.trangThai === 'CO_NGOAI_LE' ? 'exception' : undefined}
                format={() => <span style={{ fontSize: 18 }}>{d.thungDaNhan}<br /><span className="muted">/ {d.tongThung} thùng</span></span>} />
            </Col>
            <Col xs={24} md={18}>
              <Descriptions size="small" column={isMobile ? 1 : 2} bordered>
                <Descriptions.Item label="Nguồn">{d.heThongNguon}</Descriptions.Item>
                <Descriptions.Item label="Nhà cung cấp">{d.tenNhaCungCap || '—'}</Descriptions.Item>
                <Descriptions.Item label="Đơn hàng">{d.soDonHang || '—'}</Descriptions.Item>
                <Descriptions.Item label="Dự kiến đến">{fmtDate(d.ngayDuKien)}</Descriptions.Item>
                <Descriptions.Item label="Thiết bị">{fmtNum(d.soDaNhan)} / {fmtNum(d.tongSerial)} đã nhận</Descriptions.Item>
                <Descriptions.Item label="Phiếu nhập">{d.maPhieuNhap ? <a onClick={() => go('phieu-nhap')}><Mono>{d.maPhieuNhap}</Mono></a> : <span className="muted">Tự lập khi đủ thùng</span>}</Descriptions.Item>
              </Descriptions>
            </Col>
          </Row>
          {d.ngoaiLeMo > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`${d.ngoaiLeMo} ngoại lệ cần xử lý`} description="Xem tab Ngoại lệ trên trang Nhận hàng tự động. Phần hàng hợp lệ vẫn được nhập bình thường." />}
          {!daXong && !d.maPhieuNhap && d.trangThai !== 'DA_HUY' && (
            <Alert type="info" showIcon icon={<RobotOutlined />} style={{ marginBottom: 12 }}
              message="Không cần nhập serial bằng tay" description="Quét tem QR trên từng thùng (hoặc mã lô để nhận cả lô). Khi đủ thùng, hệ thống tự xếp kệ, lập phiếu nhập và ghi nhật ký." />
          )}
          <div className="section-title">Thùng hàng</div>
          <Table size="small" rowKey="id" dataSource={d.thung} pagination={false} scroll={{ x: 720 }}
            expandable={{ expandedRowRender: (t) => (
              <div className="serial-cloud">{t.serials.map((s) => <Tag key={s.serial} color={s.trangThai === 'LOI' ? 'red' : s.trangThai === 'DA_NHAP' ? 'green' : undefined}><Mono>{s.serial}</Mono></Tag>)}</div>
            ) }}
            columns={[
              { title: 'Mã thùng', dataIndex: 'maThung', render: (v) => <Mono>{v}</Mono> },
              { title: 'Model', dataIndex: 'maModel', render: (v, r) => (r.modelId ? v : <Tooltip title="Model chưa có trong danh mục"><Tag color="gold">{v}</Tag></Tooltip>) },
              { title: 'SL', dataIndex: 'soLuong', align: 'right' },
              { title: 'Trạng thái', dataIndex: 'trangThai', render: (v) => <Tag color={THUNG_STATUS[v]?.color}>{THUNG_STATUS[v]?.label}</Tag> },
              { title: 'Xếp vào', dataIndex: 'viTriXep', render: (v) => v || '—' },
              { title: 'Nhận lúc', dataIndex: 'ngayNhan', render: (v, r) => (v ? <span>{fmtDateTime(v)} <span className="muted">· {CACH_NHAN[r.cachNhan] || r.cachNhan}</span></span> : '—') },
            ]} />
        </div>
      )}
    </Drawer>
  );
}

function NgoaiLeTab({ rows, loading, reload, models }) {
  const notify = useNotify();
  const [cur, setCur] = useState(null);
  const [form] = Form.useForm();
  const [tt, setTt] = useState('MO');
  const list = rows.filter((r) => !tt || r.trangThai === tt);
  const options = (r) => (r.loai === 'MODEL_LA' ? ['NHAP_THEO_MODEL', 'TRA_NHA_CUNG_CAP']
    : r.loai === 'THIEU' ? ['XAC_NHAN_THIEU'] : ['LOAI_BO', 'TRA_NHA_CUNG_CAP']);
  const submit = async (v) => {
    try { notify.ok((await api.post(`/ngoai-le/${cur.id}/xu-ly`, v)).data.message); setCur(null); reload(); } catch (e) { notify.err(e); }
  };
  const huong = Form.useWatch('huong', form);
  return (
    <>
      <Space style={{ padding: 12 }} wrap>
        <Select value={tt} onChange={setTt} style={{ width: 180 }} options={[{ value: 'MO', label: 'Đang mở' }, { value: 'DA_XU_LY', label: 'Đã xử lý' }, { value: '', label: 'Tất cả' }]} />
        <span className="muted">Ngoại lệ là trường hợp hệ thống không tự xử lý được - chỉ phần này cần người quyết định.</span>
      </Space>
      <DataView dataSource={list} loading={loading} emptyText="Không có ngoại lệ - mọi lô hàng đang tự động chạy trơn tru"
        columns={[
          { title: 'Loại', dataIndex: 'loai', render: (v) => <Tag color={NL_TYPE[v]?.color}>{NL_TYPE[v]?.label || v}</Tag> },
          { title: 'Lô / thùng', render: (r) => <span><Mono>{r.maLo}</Mono>{r.maThung ? <><br /><span className="muted">{r.maThung}</span></> : null}</span> },
          { title: 'Mô tả', dataIndex: 'moTa', width: 360 },
          { title: 'Phát sinh', dataIndex: 'ngayTao', render: fmtDateTime },
          { title: 'Xử lý', render: (r) => (r.trangThai === 'MO'
            ? <Button size="small" type="primary" onClick={(e) => { e.stopPropagation(); form.resetFields(); form.setFieldsValue({ huong: options(r)[0] }); setCur(r); }}>Xử lý</Button>
            : <span><Tag color="green">{HUONG[r.huongXuLy] || r.huongXuLy}</Tag><br /><span className="muted">{(r.nguoiXuLy || '').replace(/\s*\(.*\)$/, '')} · {fmtDateTime(r.ngayXuLy)}</span></span>) },
        ]}
        mobileRender={(r) => (<>
          <div className="m-title"><Tag color={NL_TYPE[r.loai]?.color}>{NL_TYPE[r.loai]?.label}</Tag><Mono>{r.maLo}</Mono></div>
          <div style={{ margin: '6px 0' }}>{r.moTa}</div>
          {r.trangThai === 'MO' ? <Button block type="primary" onClick={() => { form.resetFields(); form.setFieldsValue({ huong: options(r)[0] }); setCur(r); }}>Xử lý</Button>
            : <MRow label="Đã xử lý">{HUONG[r.huongXuLy] || r.huongXuLy}</MRow>}
        </>)} />
      <Modal open={!!cur} title="Xử lý ngoại lệ" onCancel={() => setCur(null)} onOk={() => form.submit()} okText="Xác nhận" cancelText="Đóng" destroyOnHidden>
        {cur && <Alert type="warning" showIcon message={cur.moTa} style={{ marginBottom: 12 }} />}
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="huong" label="Hướng xử lý" rules={[{ required: true }]}>
            <Select options={(cur ? options(cur) : []).map((h) => ({ value: h, label: HUONG[h] }))} />
          </Form.Item>
          {huong === 'NHAP_THEO_MODEL' && (
            <Form.Item name="modelId" label="Model đúng của thiết bị" rules={[{ required: true, message: 'Chọn model' }]}
              extra="Nếu đây là model mới, hãy khai báo trong Danh mục trước rồi quay lại.">
              <Select showSearch optionFilterProp="label" options={models.map((m) => ({ value: m.id, label: `${m.maModel} - ${m.tenModel}` }))} />
            </Form.Item>
          )}
          <Form.Item name="ghiChu" label="Ghi chú"><Input.TextArea rows={2} placeholder="VD: Đã báo NCC qua email, hẹn giao bù 12/12" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}

function TuDongTab() {
  const notify = useNotify();
  const { can } = useAuth();
  const [cfg, setCfg] = useState(null);
  const edit = can(...QUAN_LY);
  useEffect(() => { api.get('/cau-hinh/tu-dong').then((r) => setCfg(r.data)).catch((e) => notify.err(e)); }, [notify]);
  const save = async (patch) => {
    const old = cfg;
    setCfg({ ...cfg, ...patch });
    try { const r = (await api.put('/cau-hinh/tu-dong', patch)).data; setCfg((c) => ({ ...c, ...r })); notify.ok(r.message); } catch (e) { setCfg(old); notify.err(e); }
  };
  if (!cfg) return <Card loading className="panel" />;
  const base = (api.defaults.baseURL || '/api').replace(/\/$/, '');
  return (
    <Row gutter={[16, 16]} style={{ padding: 12 }}>
      <Col xs={24} lg={12}>
        <Card className="panel" title={<span><RobotOutlined /> Quy tắc tự động</span>}>
          {!edit && <Alert type="info" showIcon message="Chỉ Trưởng kho / Quản trị được thay đổi" style={{ marginBottom: 12 }} />}
          <div className="auto-rule">
            <div><b>Tự động nhập kho khi đủ thùng</b><p className="muted">Quét đủ thùng của lô → hệ thống tự xếp kệ, lập phiếu nhập, ghi nhật ký. Tắt: Thủ kho phải bấm “Chốt lô”.</p></div>
            <Switch checked={cfg.nhapTuDong} disabled={!edit} onChange={(v) => save({ nhapTuDong: v })} />
          </div>
          <div className="auto-rule">
            <div><b>Tự duyệt đơn lắp đặt trong định mức</b><p className="muted">Đơn từ hệ thống lắp đặt có tổng số thiết bị ≤ định mức và kho đủ hàng khả dụng → tự duyệt. Còn lại chờ Trưởng kho duyệt.</p></div>
            <Switch checked={cfg.tuDongDuyet} disabled={!edit} onChange={(v) => save({ tuDongDuyet: v })} />
          </div>
          <div className="auto-rule">
            <div><b>Định mức tự duyệt</b><p className="muted">Số thiết bị tối đa trên mỗi đơn được duyệt tự động.</p></div>
            <InputNumber min={1} max={500} value={cfg.dinhMucTuDuyet} disabled={!edit} addonAfter="TB/đơn"
              onBlur={(e) => { const v = Number(e.target.value); if (v && v !== cfg.dinhMucTuDuyet) save({ dinhMucTuDuyet: v }); }} style={{ width: 150 }} />
          </div>
        </Card>
      </Col>
      <Col xs={24} lg={12}>
        <Card className="panel" title={<span><ApiOutlined /> Kết nối hệ thống bên ngoài</span>}>
          <p>Nhà máy, nhà cung cấp và hệ thống quản lý lắp đặt gửi dữ liệu thẳng vào kho qua API (xác thực bằng header <Mono>X-API-Key</Mono>):</p>
          <Table size="small" pagination={false} rowKey="p" columns={[{ title: 'API', dataIndex: 'p', render: (v) => <Mono>{v}</Mono> }, { title: 'Dùng để', dataIndex: 'd' }]}
            dataSource={[
              { p: 'POST /integration/asn', d: 'Báo trước lô hàng sắp giao (lô → thùng → serial)' },
              { p: 'POST /integration/gate-scan', d: 'Cổng kho / băng tải tự quét tem thùng' },
              { p: 'POST /integration/don-lap-dat', d: 'Đơn lắp đặt → yêu cầu cấp phát (tự duyệt)' },
              { p: 'GET /integration/de-xuat-dat-hang', d: 'Model dưới tồn tối thiểu cần sản xuất / đặt' },
            ]} />
          <Alert style={{ marginTop: 12 }} type={cfg.apiKeyMacDinh ? 'warning' : 'success'} showIcon
            message={cfg.apiKeyMacDinh ? 'Đang dùng API key demo mặc định' : 'Đã cấu hình API key riêng'}
            description={<>Địa chỉ gốc: <Mono copy>{base.startsWith('http') ? base : window.location.origin + base}</Mono>{cfg.apiKeyMacDinh && <> · Key demo: <Mono copy>vnpt-factory-demo-2026</Mono>. Khi triển khai thật đặt biến môi trường <Mono>INTEGRATION_API_KEY</Mono>.</>}</>} />
        </Card>
      </Col>
    </Row>
  );
}

export default function NhanHang() {
  const notify = useNotify();
  const [tab, setTab] = useState('lo');
  const [rows, setRows] = useState([]);
  const [nl, setNl] = useState([]);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [q, setQ] = useState('');
  const [tt, setTt] = useState('');
  const [feed, setFeed] = useState([]);
  const timer = useRef(null);

  const load = useCallback(async (silent) => {
    if (!silent) setLoading(true);
    try {
      const [a, b] = await Promise.all([api.get('/lo-hang'), api.get('/ngoai-le')]);
      setRows(a.data);
      setNl(b.data);
    } catch (e) { if (!silent) notify.err(e); } finally { if (!silent) setLoading(false); }
  }, [notify]);

  useEffect(() => {
    load();
    api.get('/model-thiet-bi').then((r) => setModels(r.data)).catch(() => {});
    // Lo hang moi tu nha may den bat ky luc nao -> tu cap nhat moi 15 giay
    timer.current = setInterval(() => { if (!document.hidden) load(true); }, 15000);
    return () => clearInterval(timer.current);
  }, [load]);

  const scan = async (ma) => {
    try {
      const r = (await api.post('/lo-hang/quet', { ma })).data;
      beep(r.ketQua !== 'DA_NHAN_TRUOC');
      setFeed((f) => [{ ok: r.ketQua !== 'DA_NHAN_TRUOC', ma, msg: r.message, t: Date.now() }, ...f].slice(0, 30));
      if (r.phieuNhap) notify.ok(`Đã tự động nhập kho lô ${r.lo.maLo}`, `Phiếu ${r.phieuNhap} - ${r.lo.soDaNhan} thiết bị đã lên kệ`);
      load(true);
    } catch (e) {
      beep(false);
      setFeed((f) => [{ ok: false, err: true, ma, msg: e.message, t: Date.now() }, ...f].slice(0, 30));
    }
  };

  const nlMo = nl.filter((x) => x.trangThai === 'MO').length;
  const dangCho = rows.filter((r) => r.trangThai === 'CHO_NHAN' || r.trangThai === 'DANG_NHAN');
  const list = rows.filter((r) => (!tt || r.trangThai === tt) && match(q, r.maLo, r.heThongNguon, r.tenNhaCungCap, r.soDonHang));

  return (
    <div>
      <PageHeader icon={<TruckOutlined />} title="Nhận hàng tự động"
        subtitle="Lô hàng từ nhà máy / nhà cung cấp được báo trước qua hệ thống. Hàng đến chỉ cần quét tem thùng - kho tự xếp kệ và nhập kho."
        extra={<Button icon={<ReloadOutlined />} onClick={() => load()}>Làm mới</Button>} />

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={14}>
          <Card className="panel scan-big" title={<span><InboxOutlined /> Quét tem thùng / mã lô khi hàng đến</span>}>
            <ScanInput onScan={scan} placeholder="Quét QR trên thùng (VD: TH261205-001-01) hoặc mã lô để nhận cả lô" />
            <div className="scan-feed" style={{ marginTop: 10, maxHeight: 190 }}>
              {!feed.length && <span className="muted">Chưa quét thùng nào trong phiên này.</span>}
              {feed.map((f) => (
                <div key={f.t} className={`scan-chip ${f.ok ? 'ok' : 'bad'}`}>
                  <span>{f.ok ? <CheckCircleOutlined style={{ color: '#16a34a' }} /> : <CloseCircleOutlined style={{ color: '#dc2626' }} />} <Mono>{f.ma}</Mono></span>
                  <span className="muted">{f.msg}</span>
                </div>
              ))}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card className="panel" title={<span><ThunderboltOutlined /> Đang chờ nhận</span>} styles={{ body: { maxHeight: 290, overflow: 'auto' } }}>
            {!dangCho.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có lô nào đang trên đường" />}
            {dangCho.map((r) => (
              <div key={r.id} className="lo-mini" onClick={() => setOpenId(r.id)}>
                <div><b><Mono>{r.maLo}</Mono></b> <LoTag v={r.trangThai} /><div className="muted">{r.tenNhaCungCap || r.heThongNguon} · dự kiến {fmtDate(r.ngayDuKien)}</div></div>
                <Progress percent={Math.round((r.thungDaNhan / Math.max(1, r.tongThung)) * 100)} size="small" style={{ width: 110, margin: 0 }}
                  format={() => `${r.thungDaNhan}/${r.tongThung}`} />
              </div>
            ))}
          </Card>
        </Col>
      </Row>

      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <Tabs activeKey={tab} onChange={setTab} tabBarStyle={{ padding: '0 16px', margin: 0 }} items={[
          { key: 'lo', label: <span><TruckOutlined /> Lô hàng</span>, children: (
            <>
              <Space style={{ padding: 12 }} wrap>
                <Input.Search allowClear placeholder="Tìm mã lô, nguồn, nhà cung cấp…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 280 }} />
                <Select value={tt} onChange={setTt} style={{ width: 170 }} options={[{ value: '', label: 'Mọi trạng thái' }, ...Object.entries(LO_STATUS).map(([k, v]) => ({ value: k, label: v.label }))]} />
              </Space>
              <DataView dataSource={list} loading={loading && !rows.length} onRowClick={(r) => setOpenId(r.id)} emptyText="Chưa có lô hàng. Gửi lô từ ứng dụng Nhà máy mô phỏng để bắt đầu."
                columns={[
                  { title: 'Mã lô', dataIndex: 'maLo', render: (v) => <Mono>{v}</Mono> },
                  { title: 'Nguồn', render: (r) => <span>{r.nguon === 'NHA_MAY' ? <Tag color="blue">Nhà máy</Tag> : <Tag>NCC</Tag>}{r.tenNhaCungCap || r.heThongNguon}</span> },
                  { title: 'Đơn hàng', dataIndex: 'soDonHang', render: (v) => v || '—' },
                  { title: 'Thùng', align: 'center', render: (r) => <Progress percent={Math.round((r.thungDaNhan / Math.max(1, r.tongThung)) * 100)} size="small" style={{ width: 120, margin: 0 }} format={() => `${r.thungDaNhan}/${r.tongThung}`} status={r.trangThai === 'CO_NGOAI_LE' ? 'exception' : undefined} /> },
                  { title: 'Thiết bị', dataIndex: 'tongSerial', align: 'right', render: fmtNum },
                  { title: 'Trạng thái', dataIndex: 'trangThai', render: (v, r) => <span><LoTag v={v} />{r.ngoaiLeMo > 0 && <Badge count={r.ngoaiLeMo} title="Ngoại lệ mở" />}</span> },
                  { title: 'Phiếu nhập', dataIndex: 'maPhieuNhap', render: (v) => (v ? <Mono>{v}</Mono> : '—') },
                  { title: 'Báo lúc', dataIndex: 'ngayTao', render: fmtDateTime },
                ]}
                mobileRender={(r) => (<>
                  <div className="m-title"><b><Mono>{r.maLo}</Mono></b><LoTag v={r.trangThai} /></div>
                  <MRow label="Nguồn">{r.tenNhaCungCap || r.heThongNguon}</MRow>
                  <MRow label="Thùng">{r.thungDaNhan}/{r.tongThung} · {r.tongSerial} thiết bị</MRow>
                  {r.maPhieuNhap && <MRow label="Phiếu nhập"><Mono>{r.maPhieuNhap}</Mono></MRow>}
                  {r.ngoaiLeMo > 0 && <MRow label="Ngoại lệ"><Tag color="orange">{r.ngoaiLeMo} cần xử lý</Tag></MRow>}
                </>)} />
            </>
          ) },
          { key: 'nl', label: <span><WarningOutlined /> Ngoại lệ <Badge count={nlMo} size="small" /></span>, children: <NgoaiLeTab rows={nl} loading={loading && !nl.length} reload={() => load(true)} models={models} /> },
          { key: 'cfg', label: <span><SettingOutlined /> Tự động hóa</span>, children: <TuDongTab /> },
        ]} />
      </Card>
      {nlMo > 0 && tab !== 'nl' && (
        <Alert className="float-hint" type="warning" showIcon icon={<ExclamationCircleOutlined />} message={`${nlMo} ngoại lệ đang chờ xử lý`}
          action={<Button size="small" onClick={() => setTab('nl')}>Xem</Button>} style={{ marginTop: 12 }} />
      )}
      <LoDetail id={openId} onClose={() => setOpenId(null)} onChanged={() => load(true)} />
    </div>
  );
}
