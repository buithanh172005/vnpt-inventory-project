import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AutoComplete, Button, Card, Col, DatePicker, Descriptions, Drawer, Form, Input, Modal, Progress, Result, Row, Select, Space, Table, Tag } from 'antd';
import { DeleteOutlined, DownloadOutlined, ThunderboltOutlined, ExportOutlined, PlusOutlined, PrinterOutlined, ReloadOutlined, SearchOutlined, StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api/client';
import { QUAN_LY, useAuth, useNav, useNotify } from '../context';
import { DataView, DocTag, MRow, Mono, PageHeader, StatusTag, useIsMobile } from '../components/common';
import { ScanInput } from '../components/Scanner';
import { beep, fmtDate, fmtNum } from '../utils/format';
import { exportExcel } from '../utils/excel';
import { printPhieuXuat } from '../utils/print';
import { match, selectFilter } from '../utils/search';
import { guardClose } from '../utils/guard';

/** O tim thiet bi trong kho (tim tren may chu theo Serial / ten). */
function StockPicker({ onPick, exclude }) {
  const [opts, setOpts] = useState([]);
  const [loading, setLoading] = useState(false);
  const timer = useRef();
  const reqRef = useRef(0);
  const search = (q) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const id = ++reqRef.current;
      setLoading(true);
      try {
        const r = await api.get('/thiet-bi', { params: { trangThai: 'TRONG_KHO', q, size: 20, sort: 'ngayNhap', dir: 'asc' } });
        if (id === reqRef.current) setOpts(r.data.content);
      } catch { /* bo qua */ } finally { if (id === reqRef.current) setLoading(false); }
    }, 300);
  };
  useEffect(() => { search(''); return () => clearTimeout(timer.current); }, []);
  return (
    <Select showSearch filterOption={false} onSearch={search} loading={loading} value={null} size="large" style={{ width: '100%' }}
      placeholder="Hoặc tìm thiết bị trong kho (gõ không dấu, nhiều từ; ưu tiên nhập trước - xuất trước)"
      notFoundContent={loading ? 'Đang tìm...' : 'Không có thiết bị phù hợp trong kho'}
      onChange={(id) => { const d = opts.find((x) => x.id === id); if (d) onPick(d); }}
      options={opts.filter((x) => !exclude.has(x.id)).map((d) => ({ value: d.id, label: `${d.serialNumber} · ${d.tenModel || d.tenThietBi} · ${d.viTriKho || ''}` }))} />
  );
}

function CreateDrawer({ open, onClose, onDone, presetYeuCau }) {
  const [form] = Form.useForm();
  const [items, setItems] = useState([]);
  const [yeuCaus, setYeuCaus] = useState([]);
  const [yc, setYc] = useState(null);
  const [goiY, setGoiY] = useState({ donVi: [], nguoiNhan: [], mucDich: [] });
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const notify = useNotify();
  const isMobile = useIsMobile();

  const [fifoInfo, setFifoInfo] = useState(null);
  /** Tu chon thiet bi theo nguyen tac nhap truoc - xuat truoc (FIFO) cho yeu cau da duyet. */
  const fillFifo = async (y) => {
    try {
      const r = (await api.get(`/yeu-cau/${y.id}/goi-y-xuat`)).data;
      const names = Object.fromEntries(y.chiTiet.map((c) => [c.modelId, c.tenModel]));
      setItems(r.thietBi.map((t) => ({ ...t, tenModel: names[t.modelId] })));
      setFifoInfo(r);
    } catch (e) { notify.err(e); }
  };
  const chooseYc = (y) => {
    setYc(y);
    setFifoInfo(null);
    if (y) {
      form.setFieldsValue({ nguoiNhan: y.hoTenNguoiYeuCau, boPhan: y.boPhan, mucDich: y.mucDich, khachHang: y.khachHang });
      fillFifo(y);
    } else setItems([]);
  };

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ ngayXuat: dayjs() });
    setItems([]); setResult(null); setYc(null);
    api.get('/yeu-cau', { params: { trangThai: 'DA_DUYET' } }).then((r) => {
      setYeuCaus(r.data);
      if (presetYeuCau) {
        const f = r.data.find((x) => String(x.id) === String(presetYeuCau));
        if (f) chooseYc(f);
      }
    }).catch(() => {});
    api.get('/danh-muc/goi-y').then((r) => setGoiY(r.data)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const need = useMemo(() => {
    if (!yc) return null;
    return yc.chiTiet.map((c) => ({ ...c, chon: items.filter((i) => i.modelId === c.modelId).length }));
  }, [yc, items]);

  const addDevice = (d) => {
    if (d.trangThai !== 'TRONG_KHO') {
      beep(false);
      notify.err({ message: `${d.serialNumber} đang "${d.tenTrangThai}"${d.nguoiDangGiu ? ` (${d.nguoiDangGiu})` : ''} - không thể xuất` });
      return;
    }
    if (yc) {
      const line = yc.chiTiet.find((c) => c.modelId === d.modelId);
      if (!line) { beep(false); notify.err({ message: `${d.serialNumber} (${d.tenModel || d.tenThietBi}) không thuộc yêu cầu ${yc.maYeuCau}` }); return; }
      if (items.filter((i) => i.modelId === d.modelId).length >= line.soLuong) { beep(false); notify.warn(`Đã đủ ${line.soLuong} ${line.tenModel} theo yêu cầu`); return; }
    }
    setItems((old) => {
      if (old.some((x) => x.id === d.id)) { beep(false); notify.warn(`${d.serialNumber} đã có trong phiếu`); return old; }
      beep(true);
      return [d, ...old];
    });
  };

  const onScan = async (serial) => {
    try {
      const r = await api.get('/thiet-bi/tra-cuu', { params: { serial } });
      addDevice(r.data);
    } catch (e) {
      beep(false);
      notify.err(e);
    }
  };

  const submit = async () => {
    let v;
    try { v = await form.validateFields(); } catch { return; }
    if (!items.length) { notify.warn('Chưa có thiết bị nào - hãy quét hoặc chọn thiết bị'); return; }
    if (need && need.some((n) => n.chon < n.soLuong)) {
      const ok = await new Promise((res) => Modal.confirm({ title: 'Xuất chưa đủ số lượng yêu cầu', content: 'Vẫn lập phiếu với số lượng hiện tại?', onOk: () => res(true), onCancel: () => res(false), okText: 'Vẫn xuất', cancelText: 'Quay lại' }));
      if (!ok) return;
    }
    Modal.confirm({
      title: `Xác nhận xuất ${items.length} thiết bị cho ${v.nguoiNhan}?`, centered: true, okText: 'Xuất kho', cancelText: 'Kiểm tra lại',
      content: 'Thiết bị sẽ chuyển sang trạng thái "Đã cấp phát" và ghi nhận người giữ.',
      onOk: async () => {
        setSaving(true);
        try {
          const r = await api.post('/phieu-xuat', { ...v, ngayXuat: v.ngayXuat.format('YYYY-MM-DD'), yeuCauId: yc?.id, thietBiIds: items.map((x) => x.id) });
          setResult(r.data);
          onDone();
        } catch (e) { notify.err(e); } finally { setSaving(false); }
      },
    });
  };

  const opt = (list) => (list || []).map((x) => ({ value: x }));

  return (
    <Drawer open={open} onClose={() => guardClose(!result && items.length > 0, onClose)} width={isMobile ? '100%' : 900} title="Lập phiếu xuất kho - cấp phát" destroyOnHidden
      footer={!result && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span><b>{items.length}</b> thiết bị</span>
          <Button type="primary" icon={<ExportOutlined />} loading={saving} onClick={submit} disabled={!items.length}>Xuất kho</Button>
        </div>
      )}>
      {result ? (
        <Result status="success" title={`Đã xuất kho - phiếu ${result.maPhieu}`} subTitle={result.message}
          extra={[
            <Button key="p" icon={<PrinterOutlined />} onClick={async () => printPhieuXuat((await api.get(`/phieu-xuat/${result.id}`)).data)}>In phiếu xuất (ký nhận)</Button>,
            <Button key="n" type="primary" onClick={() => { setResult(null); setItems([]); setYc(null); form.resetFields(); form.setFieldsValue({ ngayXuat: dayjs() }); }}>Lập phiếu mới</Button>,
            <Button key="c" onClick={onClose}>Đóng</Button>,
          ]} />
      ) : (
        <>
          <div className="req-box">
            <div style={{ marginBottom: 8, fontWeight: 600 }}>Xuất theo yêu cầu cấp phát đã duyệt (khuyến nghị)</div>
            <Select allowClear style={{ width: '100%' }} placeholder={yeuCaus.length ? `${yeuCaus.length} yêu cầu đang chờ xuất - chọn để tự điền thông tin` : 'Không có yêu cầu nào chờ xuất'}
              value={yc?.id} onChange={(id) => chooseYc(yeuCaus.find((x) => x.id === id) || null)}
              options={yeuCaus.map((y) => ({ value: y.id, label: `${y.maYeuCau} · ${y.hoTenNguoiYeuCau} · ${y.boPhan} · ${y.tongSoLuong} TB` }))} />
            {yc && fifoInfo && (
              <Alert style={{ marginTop: 10 }} type={fifoInfo.thieu.length ? 'warning' : 'success'} showIcon icon={<ThunderboltOutlined />}
                message={`Hệ thống đã tự chọn ${fifoInfo.thietBi.length} thiết bị theo nguyên tắc nhập trước - xuất trước (FIFO)`}
                description={fifoInfo.thieu.length ? `Không đủ hàng: ${fifoInfo.thieu.join(', ')}` : 'Lấy hàng theo vị trí kệ trong danh sách. Nếu lấy thiết bị khác, xóa dòng và quét serial thực tế.'}
                action={<Button size="small" onClick={() => fillFifo(yc)}>Chọn lại</Button>} />
            )}
            {need && (
              <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
                {need.map((n) => (
                  <div key={n.modelId} style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 10, alignItems: 'center', fontSize: 13 }}>
                    <span>{n.tenModel} <span className="muted">(tồn {n.tonKho})</span></span>
                    <Progress percent={Math.round((n.chon / n.soLuong) * 100)} size="small" format={() => `${n.chon}/${n.soLuong}`} status={n.chon >= n.soLuong ? 'success' : 'active'} />
                  </div>
                ))}
              </div>
            )}
          </div>
          <Form form={form} layout="vertical" className="doc-form">
            <Row gutter={12}>
              <Col xs={12} md={6}><Form.Item name="ngayXuat" label="Ngày xuất" rules={[{ required: true, message: 'Chọn ngày' }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs(), 'day')} /></Form.Item></Col>
              <Col xs={12} md={9}><Form.Item name="nguoiNhan" label="Người nhận" rules={[{ required: true, whitespace: true, message: 'Nhập người nhận' }]}>
                <AutoComplete options={opt(goiY.nguoiNhan)} filterOption={selectFilter} placeholder="Họ tên cán bộ nhận" /></Form.Item></Col>
              <Col xs={24} md={9}><Form.Item name="boPhan" label="Bộ phận / đơn vị" rules={[{ required: true, whitespace: true, message: 'Nhập đơn vị nhận' }]}>
                <AutoComplete options={opt(goiY.donVi)} filterOption={selectFilter} placeholder="Tổ Kỹ thuật Địa bàn 1" /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="mucDich" label="Mục đích" rules={[{ required: true, message: 'Chọn mục đích' }]}>
                <AutoComplete options={opt(goiY.mucDich)} placeholder="Lắp đặt dịch vụ cho khách hàng" /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="khachHang" label="Khách hàng / công trình"><Input placeholder="Mã KH, số hợp đồng hoặc tên công trình" /></Form.Item></Col>
            </Row>
          </Form>
          <Card size="small" className="scan-big" style={{ marginBottom: 12 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <ScanInput onScan={onScan} placeholder="Quét Serial thiết bị cần xuất" autoFocus={!isMobile} />
              <StockPicker onPick={addDevice} exclude={new Set(items.map((x) => x.id))} />
            </Space>
          </Card>
          <Table size="small" rowKey="id" dataSource={items} pagination={false} scroll={{ x: 640 }}
            locale={{ emptyText: 'Quét hoặc chọn thiết bị để thêm vào phiếu' }}
            columns={[
              { title: '#', width: 44, render: (_, __, i) => items.length - i },
              { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
              { title: 'Thiết bị', render: (_, r) => r.tenModel || r.tenThietBi },
              { title: 'Vị trí', dataIndex: 'viTriKho' },
              { title: 'Hạn BH', dataIndex: 'hanBaoHanh', render: fmtDate },
              { title: '', width: 44, render: (_, r) => <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => setItems((o) => o.filter((x) => x.id !== r.id))} /> },
            ]} />
        </>
      )}
    </Drawer>
  );
}

function DetailDrawer({ id, onClose, onChanged }) {
  const [d, setD] = useState(null);
  const [cancel, setCancel] = useState(false);
  const [reason, setReason] = useState('');
  const { can } = useAuth();
  const notify = useNotify();
  const isMobile = useIsMobile();
  useEffect(() => {
    setD(null);
    if (id) api.get(`/phieu-xuat/${id}`).then((r) => setD(r.data)).catch((e) => notify.err(e));
  }, [id, notify]);
  const huy = async () => {
    try {
      const r = await api.post(`/phieu-xuat/${id}/huy`, { lyDo: reason });
      notify.ok(r.data.message); setCancel(false); onChanged(); onClose();
    } catch (e) { notify.err(e); }
  };
  return (
    <Drawer open={!!id} onClose={onClose} width={isMobile ? '100%' : 780} loading={!d} title={d ? `Phiếu xuất ${d.maPhieu}` : ''} destroyOnHidden
      extra={d && <Space>
        <Button icon={<PrinterOutlined />} onClick={() => printPhieuXuat(d)}>In phiếu</Button>
        {can(...QUAN_LY) && d.trangThai !== 'DA_HUY' && <Button danger icon={<StopOutlined />} onClick={() => { setReason(''); setCancel(true); }}>Hủy phiếu</Button>}
      </Space>}>
      {d && (
        <div className="fade-in">
          {d.trangThai === 'DA_HUY' && <Alert type="error" showIcon style={{ marginBottom: 12 }} message="Phiếu đã bị hủy" description={d.lyDoHuy} />}
          <Descriptions bordered size="small" column={isMobile ? 1 : 2}>
            <Descriptions.Item label="Số phiếu"><Mono>{d.maPhieu}</Mono></Descriptions.Item>
            <Descriptions.Item label="Ngày xuất">{fmtDate(d.ngayXuat)}</Descriptions.Item>
            <Descriptions.Item label="Người nhận">{d.nguoiNhan}</Descriptions.Item>
            <Descriptions.Item label="Đơn vị">{d.boPhan}</Descriptions.Item>
            <Descriptions.Item label="Mục đích">{d.mucDich || '—'}</Descriptions.Item>
            <Descriptions.Item label="Khách hàng">{d.khachHang || '—'}</Descriptions.Item>
            <Descriptions.Item label="Theo yêu cầu">{d.maYeuCau ? <Tag color="blue">{d.maYeuCau}</Tag> : '—'}</Descriptions.Item>
            <Descriptions.Item label="Người lập">{d.nguoiTao}</Descriptions.Item>
          </Descriptions>
          <div className="section-title">Thiết bị ({d.soLuong})</div>
          <Table size="small" rowKey="id" dataSource={d.thietBi} pagination={{ pageSize: 20, size: 'small' }} scroll={{ x: 600 }}
            columns={[
              { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
              { title: 'Thiết bị', render: (_, r) => r.tenModel || r.tenThietBi },
              { title: 'Hiện tại', dataIndex: 'trangThai', render: (v) => <StatusTag value={v} /> },
              { title: 'Người giữ', dataIndex: 'nguoiDangGiu', render: (v) => v || '—' },
            ]} />
        </div>
      )}
      <Modal open={cancel} title="Hủy phiếu xuất" onCancel={() => setCancel(false)} onOk={huy} okText="Xác nhận hủy" cancelText="Không" okButtonProps={{ danger: true, disabled: !reason.trim() }}>
        <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="Thiết bị sẽ quay về kho. Chỉ hủy được khi các thiết bị chưa phát sinh nghiệp vụ nào sau phiếu xuất này." />
        <Input.TextArea rows={3} placeholder="Lý do hủy (bắt buộc)" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </Drawer>
  );
}

export default function PhieuXuat() {
  const { params } = useNav();
  const notify = useNotify();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(!!params.tao || !!params.yeuCau);
  const [detailId, setDetailId] = useState(null);
  const [q, setQ] = useState('');
  const [range, setRange] = useState(null);

  const load = async () => {
    setLoading(true);
    try { setRows((await api.get('/phieu-xuat')).data); } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const filtered = rows.filter((r) => {
    const okQ = match(q, r.maPhieu, r.nguoiNhan, r.boPhan, r.mucDich, r.khachHang, r.maYeuCau);
    const okD = !range || (!dayjs(r.ngayXuat).isBefore(range[0], 'day') && !dayjs(r.ngayXuat).isAfter(range[1], 'day'));
    return okQ && okD;
  });
  const sl = filtered.filter((r) => r.trangThai !== 'DA_HUY').reduce((s, r) => s + Number(r.soLuong || 0), 0);

  return (
    <div>
      <PageHeader icon={<ExportOutlined />} title="Xuất kho - cấp phát" subtitle={`${filtered.length} phiếu · ${fmtNum(sl)} thiết bị đã cấp`}
        extra={<>
          <Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button>
          <Button icon={<DownloadOutlined />} onClick={() => exportExcel({ filename: 'Danh_sach_phieu_xuat.xlsx', title: 'DANH SÁCH PHIẾU XUẤT KHO', rows: filtered,
            columns: [{ title: 'Số phiếu', key: 'maPhieu', width: 16 }, { title: 'Ngày xuất', key: 'ngayXuat', type: 'date', width: 12 }, { title: 'Người nhận', key: 'nguoiNhan', width: 22 },
              { title: 'Đơn vị', key: 'boPhan', width: 26 }, { title: 'Mục đích', key: 'mucDich', width: 30 }, { title: 'Khách hàng', key: 'khachHang', width: 30 },
              { title: 'Số lượng', key: 'soLuong', type: 'number', width: 10 }, { title: 'Theo yêu cầu', key: 'maYeuCau', width: 16 }] })}>Excel</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Lập phiếu xuất</Button>
        </>} />
      <Card className="toolbar">
        <Row gutter={[10, 10]}>
          <Col xs={24} md={14}><Input allowClear prefix={<SearchOutlined />} placeholder="Số phiếu, người nhận, đơn vị, khách hàng..." value={q} onChange={(e) => setQ(e.target.value)} /></Col>
          <Col xs={24} md={10}><DatePicker.RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" value={range} onChange={setRange} placeholder={['Từ ngày', 'Đến ngày']} /></Col>
        </Row>
      </Card>
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={filtered} loading={loading} onRowClick={(r) => setDetailId(r.id)}
          columns={[
            { title: 'Số phiếu', dataIndex: 'maPhieu', render: (v) => <Mono>{v}</Mono> },
            { title: 'Ngày', dataIndex: 'ngayXuat', render: fmtDate },
            { title: 'Người nhận', dataIndex: 'nguoiNhan' },
            { title: 'Đơn vị', dataIndex: 'boPhan', ellipsis: true },
            { title: 'Mục đích', dataIndex: 'mucDich', ellipsis: true },
            { title: 'SL', dataIndex: 'soLuong', align: 'right' },
            { title: 'Yêu cầu', dataIndex: 'maYeuCau', render: (v) => (v ? <Tag color="blue">{v}</Tag> : '—') },
            { title: 'Trạng thái', dataIndex: 'trangThai', render: (v) => <DocTag value={v} /> },
          ]}
          mobileRender={(r) => (<>
            <div className="m-title"><b><Mono>{r.maPhieu}</Mono></b><DocTag value={r.trangThai} /></div>
            <MRow label="Ngày">{fmtDate(r.ngayXuat)}</MRow>
            <MRow label="Người nhận">{r.nguoiNhan}</MRow>
            <MRow label="Đơn vị">{r.boPhan}</MRow>
            <MRow label="Số lượng"><b>{r.soLuong}</b></MRow>
          </>)} />
      </Card>
      <CreateDrawer open={creating} onClose={() => setCreating(false)} onDone={load} presetYeuCau={params.yeuCau} />
      <DetailDrawer id={detailId} onClose={() => setDetailId(null)} onChanged={load} />
    </div>
  );
}
