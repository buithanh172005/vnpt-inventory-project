import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, App as AntApp, Badge, Button, Card, Checkbox, Col, ConfigProvider, DatePicker, Descriptions, Drawer, Empty, Form,
  Input, InputNumber, Progress, Row, Segmented, Select, Space, Table, Tag, Timeline, Tooltip,
} from 'antd';
import {
  ApiOutlined, BuildOutlined, CarOutlined, CheckCircleFilled, CloseCircleFilled, DeploymentUnitOutlined, ExperimentOutlined,
  InboxOutlined, LinkOutlined, PlayCircleOutlined, PrinterOutlined, ReloadOutlined, SendOutlined, SettingOutlined,
  ShoppingCartOutlined, ThunderboltOutlined, ToolOutlined, UserAddOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import viVN from 'antd/locale/vi_VN';
import { call, getConn, saveConn, persist } from './api';

const BRAND = '#1060b0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HEX = '0123456789ABCDEF';
const ALNUM = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const rand = (chars, n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
const ymd = () => dayjs().format('YYMMDD');

/** Danh muc du phong khi chua ket noi duoc kho. */
const FALLBACK_MODELS = [
  { maModel: 'ONT-GW240', tenModel: 'ONT Wi-Fi 6 iGate GW240', loaiThietBi: 'ONT', hangSanXuat: 'VNPT Technology' },
  { maModel: 'ONT-GW040H', tenModel: 'ONT GPON iGate GW040-H', loaiThietBi: 'ONT', hangSanXuat: 'VNPT Technology' },
  { maModel: 'MESH-EW12ST', tenModel: 'Wi-Fi Mesh iGate EW12ST', loaiThietBi: 'Wi-Fi Mesh', hangSanXuat: 'VNPT Technology' },
  { maModel: 'STB-SMARTBOX', tenModel: 'SmartBox MyTV 4K', loaiThietBi: 'Set-top box', hangSanXuat: 'VNPT Technology' },
];
const PACK = { ONT: 20, 'Wi-Fi Mesh': 12, 'Set-top box': 10, 'Module quang': 50, Switch: 2, Router: 1 };

function serialFor(m) {
  const yy = dayjs().format('YY');
  switch (m.hangSanXuat) {
    case 'VNPT Technology': return `VNPT${rand(HEX, 8)}`;
    case 'ZTE': return `ZTEG${rand(HEX, 8)}`;
    case 'Cisco': return `FOC${yy}${String(1 + Math.floor(Math.random() * 52)).padStart(2, '0')}${rand(ALNUM, 4)}`;
    case 'APC': return `AS${yy}${rand('0123456789', 8)}`;
    default: return m.loaiThietBi === 'ONT' ? `48575443${rand(HEX, 8)}` : `2102${yy}${rand(ALNUM, 10)}`;
  }
}

const STEPS = ['Cấp phát linh kiện', 'Hàn SMT / lắp ráp', 'Nạp firmware', 'Kiểm tra chất lượng (QC)', 'Đóng thùng & dán tem'];

async function printLabels(cartons, title) {
  const QR = await import('qrcode');
  const items = await Promise.all(cartons.map(async (c) => ({ ...c, qr: await QR.toDataURL(c.maThung, { margin: 1, width: 200 }) })));
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<html><head><title>${title}</title><style>
    body{font-family:Arial;margin:0;padding:8mm;display:flex;flex-wrap:wrap;gap:5mm}
    .l{width:95mm;border:1.5px solid #111;border-radius:2mm;padding:4mm;display:flex;gap:4mm;page-break-inside:avoid}
    .l img{width:32mm;height:32mm}.l b{font-size:13pt;display:block;margin:1mm 0 2mm;font-family:monospace}
    .l small{font-size:8pt;color:#444}.l div{font-size:9pt;line-height:1.5}
  </style></head><body>${items.map((c) => `<div class="l"><img src="${c.qr}"/><div><small>VNPT TECHNOLOGY · THÙNG HÀNG</small><b>${c.maThung}</b>Model: ${c.maModel}<br/>Số lượng: ${c.serials.length} chiếc<br/>Lệnh SX: ${c.lenhSx || '—'}<br/>NSX: ${dayjs(c.ngaySanXuat).format('DD/MM/YYYY')}</div></div>`).join('')}
  <script>setTimeout(()=>print(),300)</script></body></html>`);
  w.document.close();
}

/* =========================================================================================== Ket noi */
function ConnDrawer({ open, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [state, setState] = useState(null);
  const { message } = AntApp.useApp();
  useEffect(() => { if (open) { form.setFieldsValue(getConn()); setState(null); } }, [open, form]);
  const test = async () => {
    const v = form.getFieldsValue();
    saveConn(v);
    setState('loading');
    try { await call('GET', '/ping'); setState('ok'); message.success('Kết nối hệ thống kho thành công'); onSaved(); } catch (e) { setState(e.message); }
  };
  return (
    <Drawer open={open} onClose={onClose} title="Kết nối hệ thống kho VNPT Inventory" width={440}>
      <Form form={form} layout="vertical">
        <Form.Item name="url" label="Địa chỉ backend" extra="VD: https://vnpt-inventory-project-production.up.railway.app"><Input /></Form.Item>
        <Form.Item name="key" label="API key (X-API-Key)" extra="Phải trùng biến INTEGRATION_API_KEY của backend"><Input.Password /></Form.Item>
        <Button type="primary" block icon={<ApiOutlined />} loading={state === 'loading'} onClick={test}>Lưu & kiểm tra kết nối</Button>
      </Form>
      {state && state !== 'loading' && <Alert style={{ marginTop: 16 }} showIcon type={state === 'ok' ? 'success' : 'error'} message={state === 'ok' ? 'Đã kết nối' : state} />}
      <Alert style={{ marginTop: 16 }} type="info" showIcon message="Ứng dụng này đóng vai hệ thống bên ngoài"
        description="Nhà máy VNPT Technology và hệ thống quản lý lắp đặt gửi dữ liệu sang kho qua API. Nhân viên kho không phải nhập serial - chỉ quét tem thùng hoặc để cổng kho tự quét." />
    </Drawer>
  );
}

/* =========================================================================================== 1. San xuat */
function SanXuat({ models, preset, onDone, orders, setOrders }) {
  const [form] = Form.useForm();
  const [run, setRun] = useState(null);
  const { message } = AntApp.useApp();
  const modelCode = Form.useWatch('maModel', form);
  const model = models.find((m) => m.maModel === modelCode);

  useEffect(() => {
    if (preset) form.setFieldsValue({ maModel: preset.maModel, soLuong: preset.soLuong });
  }, [preset, form]);
  useEffect(() => {
    if (model) form.setFieldsValue({ quyCach: PACK[model.loaiThietBi] || 10 });
  }, [model, form]);

  const start = async (v) => {
    const m = models.find((x) => x.maModel === v.maModel);
    const lenh = `LSX-${ymd()}-${rand('0123456789', 3)}`;
    const total = v.soLuong;
    setRun({ lenh, step: 0, made: 0, fail: 0, total, log: [] });
    const good = [];
    let fail = 0;
    for (let s = 0; s < STEPS.length; s++) {
      setRun((r) => ({ ...r, step: s }));
      if (s === 3) {
        for (let i = 0; i < total; i++) {
          const sn = serialFor(m);
          if (Math.random() < 0.02) { fail++; setRun((r) => ({ ...r, fail, log: [{ sn, ok: false }, ...r.log].slice(0, 12) })); } else { good.push(sn); setRun((r) => ({ ...r, made: good.length, log: [{ sn, ok: true }, ...r.log].slice(0, 12) })); }
          if (i % Math.max(1, Math.floor(total / 40)) === 0) await sleep(25);
        }
      } else await sleep(380);
    }
    const cartons = [];
    const tag = rand(ALNUM, 3);
    for (let i = 0; i < good.length; i += v.quyCach) {
      cartons.push({ maThung: `TF${ymd()}${tag}-${String(cartons.length + 1).padStart(2, '0')}`, maModel: m.maModel, tenModel: m.tenModel, serials: good.slice(i, i + v.quyCach), lenhSx: lenh, ngaySanXuat: dayjs().format('YYYY-MM-DD'), trangThai: 'THANH_PHAM' });
    }
    const order = { lenh, maModel: m.maModel, tenModel: m.tenModel, soLuong: total, dat: good.length, loi: fail, thung: cartons, ngay: new Date().toISOString() };
    setOrders([order, ...orders]);
    setRun((r) => ({ ...r, step: STEPS.length, done: order }));
    message.success(`Hoàn thành ${lenh}: ${good.length} thiết bị đạt, ${cartons.length} thùng`);
  };

  const running = run && !run.done;
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={9}>
        <Card className="panel" title={<span><BuildOutlined /> Lệnh sản xuất mới</span>}>
          <Form form={form} layout="vertical" onFinish={start} initialValues={{ soLuong: 60, quyCach: 20 }} disabled={running}>
            <Form.Item name="maModel" label="Sản phẩm (model khai báo với kho)" rules={[{ required: true, message: 'Chọn sản phẩm' }]}>
              <Select showSearch optionFilterProp="label" placeholder="Chọn model" options={models.map((m) => ({ value: m.maModel, label: `${m.maModel} - ${m.tenModel}` }))} />
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}><Form.Item name="soLuong" label="Số lượng" rules={[{ required: true }]}><InputNumber min={1} max={2000} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={12}><Form.Item name="quyCach" label="Quy cách thùng" rules={[{ required: true }]}><InputNumber min={1} max={200} addonAfter="chiếc" style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
            <Button type="primary" htmlType="submit" block size="large" icon={<PlayCircleOutlined />} loading={running}>Chạy dây chuyền</Button>
          </Form>
          <p className="muted" style={{ marginTop: 12, marginBottom: 0 }}>Serial sinh tự động theo quy tắc của hãng. Khoảng 2% sản phẩm trượt QC và bị loại trước khi đóng thùng.</p>
        </Card>
      </Col>
      <Col xs={24} lg={15}>
        <Card className="panel line-card" title={<span><DeploymentUnitOutlined /> Dây chuyền {run ? <Tag color="blue">{run.lenh}</Tag> : null}</span>}>
          {!run ? <Empty description="Chọn sản phẩm và bấm “Chạy dây chuyền”" /> : (
            <>
              <div className="line">
                {STEPS.map((s, i) => (
                  <div key={s} className={`station ${i < run.step || run.done ? 'done' : i === run.step ? 'active' : ''}`}>
                    <div className="dot">{i < run.step || run.done ? <CheckCircleFilled /> : i + 1}</div>
                    <span>{s}</span>
                  </div>
                ))}
              </div>
              <Row gutter={16} align="middle" style={{ marginTop: 18 }}>
                <Col xs={24} md={8} style={{ textAlign: 'center' }}>
                  <Progress type="dashboard" percent={Math.round(((run.made + run.fail) / run.total) * 100)} format={() => <span style={{ fontSize: 20 }}>{run.made}<br /><small className="muted">đạt QC</small></span>} />
                </Col>
                <Col xs={24} md={16}>
                  <div className="qc-feed">
                    {run.log.map((l) => <div key={l.sn} className={l.ok ? 'ok' : 'bad'}>{l.ok ? <CheckCircleFilled /> : <CloseCircleFilled />} <code>{l.sn}</code> {l.ok ? 'Đạt' : 'Trượt QC - loại'}</div>)}
                  </div>
                </Col>
              </Row>
              {run.done && (
                <Alert style={{ marginTop: 12 }} type="success" showIcon message={`Đã đóng ${run.done.thung.length} thùng (${run.done.dat} thiết bị) vào kho thành phẩm nhà máy`}
                  action={<Space direction="vertical"><Button size="small" icon={<PrinterOutlined />} onClick={() => printLabels(run.done.thung, run.lenh)}>In tem thùng</Button><Button size="small" type="primary" onClick={onDone}>Xuất xưởng →</Button></Space>} />
              )}
            </>
          )}
        </Card>
      </Col>
      <Col span={24}>
        <Card className="panel" title="Lịch sử lệnh sản xuất">
          <Table size="small" rowKey="lenh" dataSource={orders} pagination={{ pageSize: 5 }} scroll={{ x: 640 }}
            columns={[
              { title: 'Lệnh', dataIndex: 'lenh', render: (v) => <code>{v}</code> },
              { title: 'Sản phẩm', dataIndex: 'tenModel' },
              { title: 'Kế hoạch', dataIndex: 'soLuong', align: 'right' },
              { title: 'Đạt', dataIndex: 'dat', align: 'right' },
              { title: 'Loại QC', dataIndex: 'loi', align: 'right', render: (v) => (v ? <Tag color="red">{v}</Tag> : 0) },
              { title: 'Thùng', render: (r) => `${r.thung.length} thùng` },
              { title: 'Ngày', dataIndex: 'ngay', render: (v) => dayjs(v).format('DD/MM HH:mm') },
            ]} />
        </Card>
      </Col>
    </Row>
  );
}

/* =========================================================================================== 2. Xuat xuong */
function XuatXuong({ orders, setOrders, shipments, setShipments, onSent }) {
  const { message, notification } = AntApp.useApp();
  const stock = orders.flatMap((o) => o.thung.filter((t) => t.trangThai === 'THANH_PHAM'));
  const [sel, setSel] = useState([]);
  const [kb, setKb] = useState({ thieu: false, trung: false, modelLa: false });
  const [sending, setSending] = useState(false);
  const [ncc, setNcc] = useState('factory');

  const send = async () => {
    const chosen = stock.filter((t) => sel.includes(t.maThung));
    if (!chosen.length) { message.warning('Chọn ít nhất một thùng thành phẩm'); return; }
    const maLo = `LF${ymd()}-${rand('0123456789', 3)}`;
    const thung = chosen.map((t) => ({ maThung: t.maThung, maModel: t.maModel, ngaySanXuat: t.ngaySanXuat, serials: [...t.serials] }));
    // Kich ban loi de demo ngoai le
    if (kb.trung) {
      const old = shipments.flatMap((s) => s.thung).flatMap((t) => t.serials)[0];
      thung[0].serials[thung[0].serials.length - 1] = old || thung[0].serials[0];
    }
    if (kb.modelLa) thung.push({ maThung: `${thung[0].maThung}-X`, maModel: 'ONT-GW660AX', ngaySanXuat: dayjs().format('YYYY-MM-DD'), serials: Array.from({ length: 6 }, () => `VNPT${rand(HEX, 8)}`) });
    const giuLai = kb.thieu && thung.length > 1 ? [thung[thung.length - 1].maThung] : [];
    const src = ncc === 'factory'
      ? { heThongNguon: 'VNPT Technology - Nhà máy Hòa Lạc (FACTORY)', nhaCungCap: { ten: 'VNPT Technology - Nhà máy Hòa Lạc', maSoThue: '0105523610', diaChi: 'Khu CNC Hòa Lạc, Thạch Thất, Hà Nội', soDienThoai: '024 3998 8888', email: 'factory@vnpt-technology.vn' } }
      : { heThongNguon: 'Cổng nhà cung cấp - Công ty CP Thiết bị Viễn thông Đông Dương', nhaCungCap: { ten: 'Công ty CP Thiết bị Viễn thông Đông Dương', maSoThue: '0201234567' } };
    setSending(true);
    try {
      const r = await call('POST', '/asn', { maLo, soDonHang: `PO-${ymd()}-${rand('0123456789', 3)}`, ...src, ngayDuKien: dayjs().format('YYYY-MM-DD'), ghiChu: 'Giao từ ứng dụng mô phỏng nhà máy', thung });
      setShipments([{ maLo, thung, giuLai, daQuet: [], trangThai: 'DANG_VAN_CHUYEN', ngay: new Date().toISOString(), ketQua: r }, ...shipments]);
      setOrders(orders.map((o) => ({ ...o, thung: o.thung.map((t) => (sel.includes(t.maThung) ? { ...t, trangThai: 'DA_XUAT', maLo } : t)) })));
      setSel([]);
      notification.success({ message: `Đã gửi thông báo giao hàng ${maLo}`, description: r.message });
      onSent();
    } catch (e) {
      notification.error({ message: e.message, description: (e.errors || []).map((x) => x.thongBao).join('; ') });
    } finally { setSending(false); }
  };

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={15}>
        <Card className="panel" title={<span><InboxOutlined /> Kho thành phẩm nhà máy</span>} extra={<span className="muted">{stock.length} thùng sẵn sàng</span>}>
          <Table size="small" rowKey="maThung" dataSource={stock} pagination={{ pageSize: 8 }} scroll={{ x: 560 }}
            rowSelection={{ selectedRowKeys: sel, onChange: setSel }}
            locale={{ emptyText: <Empty description="Chưa có thành phẩm - chạy dây chuyền sản xuất trước" /> }}
            columns={[
              { title: 'Mã thùng', dataIndex: 'maThung', render: (v) => <code>{v}</code> },
              { title: 'Model', dataIndex: 'maModel' },
              { title: 'SL', render: (r) => r.serials.length, align: 'right' },
              { title: 'Lệnh SX', dataIndex: 'lenhSx' },
            ]} />
        </Card>
      </Col>
      <Col xs={24} lg={9}>
        <Card className="panel" title={<span><SendOutlined /> Xuất xưởng & báo trước cho kho</span>}>
          <Form layout="vertical">
            <Form.Item label="Bên giao hàng">
              <Segmented block value={ncc} onChange={setNcc} options={[{ value: 'factory', label: 'Nhà máy VNPT' }, { value: 'ncc', label: 'Nhà cung cấp' }]} />
            </Form.Item>
            <Form.Item label="Kịch bản ngoại lệ (để demo)">
              <Space direction="vertical">
                <Checkbox checked={kb.thieu} onChange={(e) => setKb({ ...kb, thieu: e.target.checked })}>Xe giao thiếu 1 thùng (giao bù sau)</Checkbox>
                <Checkbox checked={kb.trung} onChange={(e) => setKb({ ...kb, trung: e.target.checked })}>Dán nhầm 1 serial đã giao trước đó</Checkbox>
                <Checkbox checked={kb.modelLa} onChange={(e) => setKb({ ...kb, modelLa: e.target.checked })}>Kèm 1 thùng model mới kho chưa khai báo</Checkbox>
              </Space>
            </Form.Item>
          </Form>
          <Button type="primary" size="large" block icon={<SendOutlined />} loading={sending} disabled={!sel.length} onClick={send}>
            Gửi ASN & xuất {sel.length || ''} thùng
          </Button>
          <Button block style={{ marginTop: 8 }} icon={<PrinterOutlined />} disabled={!sel.length} onClick={() => printLabels(stock.filter((t) => sel.includes(t.maThung)), 'Tem thùng')}>In tem các thùng đã chọn</Button>
          <p className="muted" style={{ marginTop: 12, marginBottom: 0 }}>ASN (Advance Shipping Notice) gửi trước danh sách lô → thùng → serial. Kho tự tạo lô chờ nhận và kiểm tra trùng / sai model ngay lúc này.</p>
        </Card>
      </Col>
    </Row>
  );
}

/* =========================================================================================== 3. Giao den kho */
function GiaoHang({ shipments, setShipments }) {
  const { notification } = AntApp.useApp();
  const [busy, setBusy] = useState(null);
  const [log, setLog] = useState([]);
  const [track, setTrack] = useState({});
  const ref = useRef(shipments);
  ref.current = shipments;

  const refresh = useCallback(async (maLo) => {
    try { const d = await call('GET', `/lo-hang/${encodeURIComponent(maLo)}`); setTrack((t) => ({ ...t, [maLo]: d })); } catch (e) { setTrack((t) => ({ ...t, [maLo]: { err: e.message } })); }
  }, []);
  useEffect(() => { shipments.slice(0, 6).forEach((s) => refresh(s.maLo)); }, [shipments.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (maLo, fn) => setShipments(ref.current.map((s) => (s.maLo === maLo ? fn(s) : s)));

  const scanAll = async (s, only) => {
    setBusy(s.maLo);
    const list = only || s.thung.map((t) => t.maThung).filter((m) => !s.giuLai.includes(m) && !s.daQuet.includes(m));
    for (const ma of list) {
      try {
        const r = await call('POST', '/gate-scan', { ma });
        setLog((l) => [{ t: Date.now() + Math.random(), ma, ok: true, msg: r.message }, ...l].slice(0, 40));
        update(s.maLo, (x) => ({ ...x, daQuet: [...new Set([...x.daQuet, ma])], trangThai: 'DA_DEN', giuLai: x.giuLai.filter((g) => g !== ma) }));
        if (r.phieuNhap) notification.success({ message: `Kho đã tự nhập lô ${s.maLo}`, description: `Phiếu nhập ${r.phieuNhap} - không ai phải gõ serial.` });
      } catch (e) {
        setLog((l) => [{ t: Date.now() + Math.random(), ma, ok: false, msg: e.message }, ...l].slice(0, 40));
      }
      await sleep(700);
    }
    setBusy(null);
    refresh(s.maLo);
  };

  if (!shipments.length) return <Card className="panel"><Empty description="Chưa có lô nào xuất xưởng" /></Card>;
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={15}>
        {shipments.map((s) => {
          const t = track[s.maLo];
          const cho = s.thung.filter((x) => !s.daQuet.includes(x.maThung) && !s.giuLai.includes(x.maThung));
          return (
            <Card key={s.maLo} className="panel ship" style={{ marginBottom: 12 }}
              title={<span><CarOutlined /> Lô <code>{s.maLo}</code> <Tag color={s.trangThai === 'DA_DEN' ? 'green' : 'blue'}>{s.trangThai === 'DA_DEN' ? 'Đã đến kho' : 'Đang vận chuyển'}</Tag></span>}
              extra={<Button size="small" icon={<ReloadOutlined />} onClick={() => refresh(s.maLo)}>Trạng thái kho</Button>}>
              <div className="truck-row">
                {s.thung.map((x) => (
                  <Tooltip key={x.maThung} title={`${x.maThung} · ${x.maModel} · ${x.serials.length} chiếc`}>
                    <div className={`box ${s.daQuet.includes(x.maThung) ? 'in' : s.giuLai.includes(x.maThung) ? 'held' : ''}`}><InboxOutlined /></div>
                  </Tooltip>
                ))}
              </div>
              <Space wrap style={{ marginTop: 10 }}>
                <Button type="primary" icon={<CarOutlined />} loading={busy === s.maLo} disabled={!cho.length || !!busy} onClick={() => scanAll(s)}>
                  Xe đến cổng kho - tự quét {cho.length} thùng
                </Button>
                {s.giuLai.length > 0 && <Button icon={<ThunderboltOutlined />} disabled={!!busy} onClick={() => scanAll(s, s.giuLai)}>Giao bù {s.giuLai.length} thùng thiếu</Button>}
              </Space>
              {t && !t.err && (
                <Descriptions size="small" column={2} style={{ marginTop: 12 }} bordered>
                  <Descriptions.Item label="Trạng thái tại kho">{{ CHO_NHAN: 'Chờ hàng đến', DANG_NHAN: 'Đang nhận', DA_NHAP: 'Đã nhập kho', CO_NGOAI_LE: 'Có ngoại lệ', DA_HUY: 'Đã hủy' }[t.trangThai] || t.trangThai}</Descriptions.Item>
                  <Descriptions.Item label="Thùng đã nhận">{t.thungDaNhan}/{t.tongThung}</Descriptions.Item>
                  <Descriptions.Item label="Phiếu nhập">{t.maPhieuNhap || '—'}</Descriptions.Item>
                  <Descriptions.Item label="Ngoại lệ mở">{t.ngoaiLeMo ? <Tag color="orange">{t.ngoaiLeMo}</Tag> : 0}</Descriptions.Item>
                </Descriptions>
              )}
              {t?.err && <Alert style={{ marginTop: 12 }} type="error" showIcon message={t.err} />}
            </Card>
          );
        })}
      </Col>
      <Col xs={24} lg={9}>
        <Card className="panel gate" title={<span><ApiOutlined /> Đầu đọc cổng kho</span>}>
          {!log.length && <span className="muted">Khi xe vào, đầu đọc quét tem từng thùng trên băng tải và gửi về hệ thống kho.</span>}
          <Timeline items={log.map((l) => ({ key: l.t, color: l.ok ? 'green' : 'red', children: <div><code>{l.ma}</code><div className="muted" style={{ fontSize: 12 }}>{l.msg}</div></div> }))} />
        </Card>
      </Col>
    </Row>
  );
}

/* =========================================================================================== 4. Don lap dat */
const GOI = {
  'FiberVNN Home 1': [{ maModel: 'ONT-GW040H', soLuong: 1 }],
  'FiberVNN Home Wi-Fi 6': [{ maModel: 'ONT-GW240', soLuong: 1 }, { maModel: 'MESH-EW12ST', soLuong: 1 }],
  'Home Combo + MyTV': [{ maModel: 'ONT-F670L', soLuong: 1 }, { maModel: 'STB-SMARTBOX', soLuong: 1 }],
  'Doanh nghiệp - Fiber Business': [{ maModel: 'ONT-HG8145V5', soLuong: 1 }, { maModel: 'SW-S5735', soLuong: 1 }],
  'Dự án chung cư (lắp hàng loạt)': [{ maModel: 'ONT-GW240', soLuong: 12 }, { maModel: 'MESH-EW12ST', soLuong: 6 }],
};
const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi'];
const TEN = ['Văn An', 'Thị Bích', 'Minh Châu', 'Quốc Dũng', 'Thu Hà', 'Đức Huy', 'Ngọc Lan', 'Gia Bảo'];
const DUONG = ['Trần Thành Ngọ', 'Phan Đăng Lưu', 'Trần Tất Văn', 'Lê Quốc Uy', 'Nguyễn Lương Bằng', 'Đẩu Sơn'];
const randCustomer = () => ({
  khachHang: `${HO[Math.floor(Math.random() * HO.length)]} ${TEN[Math.floor(Math.random() * TEN.length)]} - ${rand('0123456789', 3)}.${rand('0123456789', 3)}.${rand('0123456789', 4)}`,
  diaChi: `Số ${1 + Math.floor(Math.random() * 300)} ${DUONG[Math.floor(Math.random() * DUONG.length)]}, ${Math.random() < 0.6 ? 'phường Kiến An' : 'phường Phù Liễn'}, TP. Hải Phòng`,
});

function DonLapDat({ installs, setInstalls }) {
  const [form] = Form.useForm();
  const { notification } = AntApp.useApp();
  const [sending, setSending] = useState(false);
  const goi = Form.useWatch('goiCuoc', form);

  useEffect(() => { form.setFieldsValue({ ...randCustomer(), goiCuoc: 'FiberVNN Home Wi-Fi 6', kyThuatVien: 'kythuat01', boPhan: 'Tổ Kỹ thuật Kiến An 1', ngayHen: dayjs().add(1, 'day') }); }, [form]);
  const send = async (v) => {
    const maDon = `DLD-${ymd()}-${rand('0123456789', 4)}`;
    setSending(true);
    try {
      const r = await call('POST', '/don-lap-dat', { ...v, maDon, ngayHen: v.ngayHen?.format('YYYY-MM-DD'), thietBi: GOI[v.goiCuoc] });
      setInstalls([{ maDon, ...v, ngayHen: v.ngayHen?.format('YYYY-MM-DD'), ketQua: r, ngay: new Date().toISOString() }, ...installs]);
      notification[r.trangThai === 'DA_DUYET' ? 'success' : 'warning']({ message: `${maDon} → ${r.maYeuCau}`, description: r.trangThai === 'DA_DUYET' ? 'Kho đã TỰ ĐỘNG duyệt cấp phát (trong định mức, đủ hàng).' : `Chờ Trưởng kho duyệt: ${r.lyDoChoDuyet || r.message}` });
      form.setFieldsValue(randCustomer());
    } catch (e) {
      notification.error({ message: e.message, description: (e.errors || []).map((x) => x.thongBao).join('; ') });
    } finally { setSending(false); }
  };
  const recheck = async (d) => {
    try { const r = await call('GET', `/don-lap-dat/${encodeURIComponent(d.maDon)}`); setInstalls(installs.map((x) => (x.maDon === d.maDon ? { ...x, ketQua: { ...x.ketQua, ...r } } : x))); } catch (e) { notification.error({ message: e.message }); }
  };
  const ST = { DA_DUYET: ['green', 'Đã duyệt - chờ xuất'], CHO_DUYET: ['gold', 'Chờ duyệt tay'], DA_XUAT: ['blue', 'Kho đã xuất'], TU_CHOI: ['red', 'Bị từ chối'], DA_HUY: ['default', 'Đã hủy'] };

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={9}>
        <Card className="panel" title={<span><UserAddOutlined /> Hệ thống quản lý lắp đặt</span>}
          extra={<Button size="small" onClick={() => form.setFieldsValue(randCustomer())}>KH ngẫu nhiên</Button>}>
          <Form form={form} layout="vertical" onFinish={send}>
            <Form.Item name="khachHang" label="Khách hàng" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="diaChi" label="Địa chỉ lắp đặt"><Input /></Form.Item>
            <Form.Item name="goiCuoc" label="Gói dịch vụ" rules={[{ required: true }]}>
              <Select options={Object.keys(GOI).map((g) => ({ value: g, label: g }))} />
            </Form.Item>
            {goi && <div className="goi">{GOI[goi].map((x) => <Tag key={x.maModel}>{x.soLuong} × {x.maModel}</Tag>)}</div>}
            <Row gutter={12}>
              <Col span={12}><Form.Item name="kyThuatVien" label="Kỹ thuật viên"><Select options={['kythuat01', 'kythuat02', 'kythuat03'].map((k) => ({ value: k, label: k }))} /></Form.Item></Col>
              <Col span={12}><Form.Item name="ngayHen" label="Ngày hẹn"><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
            <Form.Item name="boPhan" label="Tổ kỹ thuật"><Input /></Form.Item>
            <Button type="primary" htmlType="submit" block size="large" icon={<SendOutlined />} loading={sending}>Gửi đơn sang kho</Button>
          </Form>
        </Card>
      </Col>
      <Col xs={24} lg={15}>
        <Card className="panel" title="Đơn đã gửi" extra={<span className="muted hide-sm">Đơn nhỏ được kho tự duyệt; đơn lớn / thiếu hàng chờ Trưởng kho</span>}>
          <Table size="small" rowKey="maDon" dataSource={installs} pagination={{ pageSize: 8 }} scroll={{ x: 640 }}
            columns={[
              { title: 'Mã đơn', dataIndex: 'maDon', render: (v) => <code>{v}</code> },
              { title: 'Khách hàng', dataIndex: 'khachHang', ellipsis: true },
              { title: 'Gói', dataIndex: 'goiCuoc' },
              { title: 'Yêu cầu kho', render: (r) => <code>{r.ketQua?.maYeuCau}</code> },
              { title: 'Trạng thái', render: (r) => { const s = ST[r.ketQua?.trangThai] || ['default', r.ketQua?.trangThai]; return <Tooltip title={r.ketQua?.lyDoChoDuyet || r.ketQua?.message}><Tag color={s[0]}>{s[1]}</Tag></Tooltip>; } },
              { title: '', render: (r) => <Button size="small" icon={<ReloadOutlined />} onClick={() => recheck(r)} /> },
            ]} />
        </Card>
      </Col>
    </Row>
  );
}

/* =========================================================================================== 5. Ke hoach */
function KeHoach({ onPlan }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState(null);
  const load = useCallback(async () => { setErr(null); try { setRows(await call('GET', '/de-xuat-dat-hang')); } catch (e) { setErr(e.message); setRows([]); } }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <Card className="panel" title={<span><ShoppingCartOutlined /> Đề xuất sản xuất / đặt hàng từ kho</span>} extra={<Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button>}>
      {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 12 }} />}
      <p className="muted">Kho công bố các model đang dưới mức tồn tối thiểu. Nhà máy dùng để lên lệnh sản xuất - vòng khép kín kho ↔ sản xuất.</p>
      <Table size="small" rowKey="maModel" loading={rows === null} dataSource={rows || []} pagination={false} scroll={{ x: 560 }}
        locale={{ emptyText: <Empty description="Mọi model đều đủ tồn kho" /> }}
        columns={[
          { title: 'Model', dataIndex: 'maModel', render: (v) => <code>{v}</code> },
          { title: 'Tên', dataIndex: 'tenModel' },
          { title: 'Tồn / tối thiểu', render: (r) => <span><b style={{ color: '#dc2626' }}>{r.tonKho}</b> / {r.tonToiThieu}</span> },
          { title: 'Đề xuất', dataIndex: 'soLuongDeXuat', align: 'right' },
          { title: '', render: (r) => (r.hangSanXuat === 'VNPT Technology'
            ? <Button size="small" type="primary" icon={<ToolOutlined />} onClick={() => onPlan({ maModel: r.maModel, soLuong: r.soLuongDeXuat })}>Lên lệnh SX</Button>
            : <Tag>Đặt NCC</Tag>) },
        ]} />
    </Card>
  );
}

/* =========================================================================================== Khung */
function Main() {
  const [tab, setTab] = useState('sx');
  const [conn, setConn] = useState(false);
  const [online, setOnline] = useState(null);
  const [models, setModels] = useState(FALLBACK_MODELS);
  const [preset, setPreset] = useState(null);
  const P = useMemo(() => ({ o: persist('orders', []), s: persist('shipments', []), i: persist('installs', []) }), []);
  const [orders, setO] = useState(P.o[0]);
  const [shipments, setS] = useState(P.s[0]);
  const [installs, setI] = useState(P.i[0]);
  const setOrders = (v) => { setO(v); P.o[1](v); };
  const setShipments = (v) => { setS(v); P.s[1](v); };
  const setInstalls = (v) => { setI(v); P.i[1](v); };

  const ping = useCallback(async () => {
    try { await call('GET', '/ping'); setOnline(true); const m = await call('GET', '/models'); if (m?.length) setModels(m); } catch { setOnline(false); }
  }, []);
  useEffect(() => { ping(); }, [ping]);

  const tabs = [
    { key: 'sx', icon: <BuildOutlined />, label: 'Sản xuất' },
    { key: 'xx', icon: <SendOutlined />, label: 'Xuất xưởng' },
    { key: 'gh', icon: <CarOutlined />, label: 'Giao đến kho', badge: shipments.filter((s) => s.trangThai !== 'DA_DEN' || s.giuLai.length).length },
    { key: 'ld', icon: <UserAddOutlined />, label: 'Đơn lắp đặt' },
    { key: 'kh', icon: <ExperimentOutlined />, label: 'Kế hoạch' },
  ];
  const conn_ = getConn();
  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <img src="/logo-vnpt.png" alt="VNPT" />
          <div><b>VNPT Technology · Nhà máy Hòa Lạc</b><span>Mô phỏng sản xuất & hệ thống lắp đặt → kết nối kho VNPT Inventory</span></div>
        </div>
        <Space>
          <Tooltip title={conn_.url}>
            <Badge status={online ? 'success' : online === false ? 'error' : 'processing'} text={<span className="conn-text">{online ? 'Đã kết nối kho' : online === false ? 'Mất kết nối kho' : 'Đang kết nối…'}</span>} />
          </Tooltip>
          <Button icon={<SettingOutlined />} onClick={() => setConn(true)}>Kết nối</Button>
          <Button type="link" icon={<LinkOutlined />} href={conn_.url.replace(/\/api$/, '')} target="_blank" className="hide-sm">Mở hệ thống kho</Button>
        </Space>
      </header>
      {online === false && (
        <Alert banner type="warning" showIcon message="Chưa kết nối được hệ thống kho. Vẫn có thể chạy dây chuyền; gửi lô / đơn sẽ báo lỗi cho tới khi kết nối."
          action={<Button size="small" onClick={() => setConn(true)}>Cấu hình</Button>} />
      )}
      <nav className="nav">
        {tabs.map((t) => (
          <button key={t.key} type="button" className={tab === t.key ? 'on' : ''} onClick={() => setTab(t.key)}>
            {t.icon}<span>{t.label}</span>{t.badge ? <Badge count={t.badge} size="small" /> : null}
          </button>
        ))}
      </nav>
      <main className="content">
        <div className="flow hide-sm">
          <span className={tab === 'sx' ? 'on' : ''}>① Sản xuất</span>→<span className={tab === 'xx' ? 'on' : ''}>② Báo trước (ASN)</span>→<span className={tab === 'gh' ? 'on' : ''}>③ Quét thùng tại cổng kho</span>→<span>④ Kho tự nhập</span>→<span className={tab === 'ld' ? 'on' : ''}>⑤ Đơn lắp đặt tự duyệt</span>
        </div>
        {tab === 'sx' && <SanXuat models={models} preset={preset} orders={orders} setOrders={setOrders} onDone={() => setTab('xx')} />}
        {tab === 'xx' && <XuatXuong orders={orders} setOrders={setOrders} shipments={shipments} setShipments={setShipments} onSent={() => setTab('gh')} />}
        {tab === 'gh' && <GiaoHang shipments={shipments} setShipments={setShipments} />}
        {tab === 'ld' && <DonLapDat installs={installs} setInstalls={setInstalls} />}
        {tab === 'kh' && <KeHoach onPlan={(p) => { setPreset({ ...p, t: Date.now() }); setTab('sx'); }} />}
        <div className="foot">
          <span className="muted">Dữ liệu mô phỏng lưu trên trình duyệt này.</span>
          <Button size="small" type="link" danger onClick={() => { setOrders([]); setShipments([]); setInstalls([]); }}>Xóa dữ liệu mô phỏng</Button>
        </div>
      </main>
      <ConnDrawer open={conn} onClose={() => setConn(false)} onSaved={ping} />
    </div>
  );
}

export default function App() {
  return (
    <ConfigProvider locale={viVN} theme={{ token: { colorPrimary: BRAND, borderRadius: 8, fontFamily: "'Inter', -apple-system, 'Segoe UI', Roboto, sans-serif" } }}>
      <AntApp><Main /></AntApp>
    </ConfigProvider>
  );
}

