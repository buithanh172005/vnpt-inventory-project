import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Form, Input, Modal, Result, Row, Select, Space, Table, Tabs, Tag, Typography, Upload } from 'antd';
import {
  CheckCircleOutlined, CloudUploadOutlined, DeleteOutlined, DownloadOutlined, ImportOutlined, PlusOutlined, PrinterOutlined,
  QrcodeOutlined, ReloadOutlined, SafetyCertificateOutlined, SearchOutlined, StopOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api/client';
import { QUAN_LY, useAuth, useNav, useNotify } from '../context';
import { DataView, DocTag, MRow, Mono, PageHeader, StatusTag, useIsMobile } from '../components/common';
import { ScanInput } from '../components/Scanner';
import { beep, fmtDate, fmtMoney, fmtNum } from '../utils/format';
import { downloadImportTemplate, exportExcel, readImportFile } from '../utils/excel';
import { printLabels, printPhieuNhap } from '../utils/print';
import { match, selectFilter } from '../utils/search';
import { guardClose } from '../utils/guard';

let seq = 0;
const key = () => `r${++seq}`;

/* ===================================================================== Lap phieu */
function CreateDrawer({ open, onClose, onDone, suppliers, models }) {
  const [form] = Form.useForm();
  const [rows, setRows] = useState([]);
  const [modelId, setModelId] = useState(null);
  const [viTri, setViTri] = useState('');
  const [rowErrors, setRowErrors] = useState({});
  const [generalErrors, setGeneralErrors] = useState([]);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkedOk, setCheckedOk] = useState(false);
  const [result, setResult] = useState(null);
  const notify = useNotify();
  const isMobile = useIsMobile();
  const modelMap = useMemo(() => new Map(models.map((m) => [m.id, m])), [models]);
  const activeModels = models.filter((m) => m.kichHoat);

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ ngayNhap: dayjs() });
      setRows([]); setRowErrors({}); setGeneralErrors([]); setCheckedOk(false); setResult(null);
    }
  }, [open, form]);

  const addSerial = (serial) => {
    if (!modelId) {
      beep(false);
      notify.warn('Chọn model thiết bị trước khi quét Serial');
      return;
    }
    setRows((old) => {
      if (old.some((r) => r.serialNumber === serial)) {
        beep(false);
        notify.warn(`Serial ${serial} đã có trong danh sách`);
        return old;
      }
      beep(true);
      const m = modelMap.get(modelId);
      return [{ key: key(), modelId, serialNumber: serial, viTriKho: viTri || null, giaNhap: m?.donGia ?? null, hanBaoHanh: null }, ...old];
    });
    setCheckedOk(false);
  };

  const importFile = async (file) => {
    const hide = notify.message.loading('Đang đọc file...', 0);
    try {
      const list = await readImportFile(file);
      if (!list.length) {
        notify.warn('Không tìm thấy dòng dữ liệu nào có Serial trong file');
        return false;
      }
      const byMa = new Map(models.map((m) => [m.maModel.toUpperCase(), m]));
      const unknown = new Set();
      const added = list.map((x) => {
        const m = x.maModel ? byMa.get(x.maModel) : modelMap.get(modelId);
        if (x.maModel && !m) unknown.add(x.maModel);
        return { key: key(), modelId: m?.id ?? null, maModelFile: x.maModel, serialNumber: x.serialNumber, viTriKho: x.viTriKho || viTri || null,
          giaNhap: x.giaNhap ?? m?.donGia ?? null, hanBaoHanh: x.hanBaoHanh, ghiChu: x.ghiChu };
      });
      setRows((old) => [...old, ...added]);
      setCheckedOk(false);
      notify.ok(`Đã đọc ${fmtNum(added.length)} dòng từ file ${file.name}`,
        unknown.size ? `Mã model chưa có trong danh mục: ${[...unknown].join(', ')}. Hãy chọn model cho các dòng này hoặc khai báo model mới.` : undefined);
    } catch (e) {
      notify.err({ message: `Không đọc được file: ${e.message}` });
    } finally {
      hide();
    }
    return false;
  };

  const payload = () => {
    const v = form.getFieldsValue();
    return {
      ngayNhap: v.ngayNhap ? v.ngayNhap.format('YYYY-MM-DD') : null,
      nhaCungCapId: v.nhaCungCapId,
      soChungTu: v.soChungTu, nguoiGiao: v.nguoiGiao, ghiChu: v.ghiChu, viTriKhoMacDinh: viTri || null,
      thietBi: rows.map((r) => ({ modelId: r.modelId, serialNumber: r.serialNumber, viTriKho: r.viTriKho, giaNhap: r.giaNhap, hanBaoHanh: r.hanBaoHanh, ghiChu: r.ghiChu })),
    };
  };

  const applyErrors = (errors) => {
    const map = {};
    const general = [];
    (errors || []).forEach((e) => {
      if (e.dong) {
        const r = rows[e.dong - 1];
        if (r) map[r.key] = [...(map[r.key] || []), e.thongBao];
      } else general.push(e.thongBao);
    });
    setRowErrors(map);
    setGeneralErrors(general);
  };

  const check = async () => {
    try { await form.validateFields(); } catch { return; }
    setChecking(true);
    try {
      const r = await api.post('/phieu-nhap/kiem-tra', payload());
      applyErrors(r.data.errors);
      setCheckedOk(r.data.hopLe);
      if (r.data.hopLe) notify.ok(`Dữ liệu hợp lệ: ${fmtNum(r.data.soDong)} thiết bị, tổng ${fmtMoney(r.data.tongGiaTri)}`);
      else notify.err({ message: `Phát hiện ${r.data.errors.length} lỗi - các dòng lỗi được tô đỏ`, errors: r.data.errors });
    } catch (e) {
      notify.err(e);
    } finally {
      setChecking(false);
    }
  };

  const save = async () => {
    try { await form.validateFields(); } catch { return; }
    if (!rows.length) {
      notify.warn('Chưa có thiết bị nào trong phiếu');
      return;
    }
    Modal.confirm({
      title: 'Xác nhận lập phiếu nhập kho?',
      content: `Nhập ${fmtNum(rows.length)} thiết bị vào kho. Sau khi lưu, chỉ Trưởng kho mới được hủy phiếu.`,
      okText: 'Lưu phiếu nhập', cancelText: 'Kiểm tra lại', centered: true,
      onOk: async () => {
        setSaving(true);
        try {
          const r = await api.post('/phieu-nhap', payload());
          setResult(r.data);
          onDone();
        } catch (e) {
          applyErrors(e.errors);
          notify.err(e);
        } finally {
          setSaving(false);
        }
      },
    });
  };

  const printAfter = async (labels) => {
    try {
      const d = (await api.get(`/phieu-nhap/${result.id}`)).data;
      if (labels) printLabels(d.thietBi); else printPhieuNhap(d);
    } catch (e) { notify.err(e); }
  };

  const tong = rows.reduce((s, r) => s + Number(r.giaNhap || 0), 0);
  const byModel = rows.reduce((m, r) => { const k = modelMap.get(r.modelId)?.tenModel || r.maModelFile || 'Chưa chọn model'; m[k] = (m[k] || 0) + 1; return m; }, {});
  const errCount = Object.keys(rowErrors).length;

  const cols = [
    { title: '#', width: 50, render: (_, __, i) => rows.length - i },
    { title: 'Serial Number', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
    { title: 'Model', dataIndex: 'modelId', width: 230, render: (v, r) => (
      <Select size="small" style={{ width: '100%' }} value={v} status={!v ? 'error' : undefined} placeholder={r.maModelFile ? `${r.maModelFile} (chưa có)` : 'Chọn model'}
        showSearch filterOption={selectFilter} options={activeModels.map((m) => ({ value: m.id, label: m.tenModel }))}
        onChange={(nv) => { setRows((old) => old.map((x) => (x.key === r.key ? { ...x, modelId: nv, giaNhap: x.giaNhap ?? modelMap.get(nv)?.donGia } : x))); setCheckedOk(false); }} />) },
    { title: 'Vị trí', dataIndex: 'viTriKho', width: 100, render: (v) => v || <span className="muted">mặc định</span> },
    { title: 'Đơn giá', dataIndex: 'giaNhap', width: 120, align: 'right', render: fmtMoney },
    { title: 'Lỗi', width: 220, render: (_, r) => (rowErrors[r.key] ? <Typography.Text type="danger" style={{ fontSize: 12 }}>{rowErrors[r.key].join('; ')}</Typography.Text> : null) },
    { title: '', width: 44, render: (_, r) => <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => { setRows((o) => o.filter((x) => x.key !== r.key)); setCheckedOk(false); }} /> },
  ];

  return (
    <Drawer open={open} onClose={() => guardClose(!result && (rows.length > 0 || form.isFieldsTouched()), onClose)} width={isMobile ? '100%' : 1000} title="Lập phiếu nhập kho" destroyOnHidden
      footer={!result && (
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <Space wrap>
            <b>{fmtNum(rows.length)}</b> thiết bị · <b>{fmtMoney(tong)}</b>
            {errCount > 0 && <Tag color="red">{errCount} dòng lỗi</Tag>}
            {checkedOk && <Tag color="green" icon={<CheckCircleOutlined />}>Đã kiểm tra hợp lệ</Tag>}
          </Space>
          <Space>
            <Button onClick={check} loading={checking} icon={<SafetyCertificateOutlined />}>Kiểm tra</Button>
            <Button type="primary" onClick={save} loading={saving} icon={<ImportOutlined />} disabled={!rows.length}>Lưu phiếu nhập</Button>
          </Space>
        </div>
      )}>
      {result ? (
        <Result status="success" title={`Đã nhập kho - phiếu ${result.maPhieu}`} subTitle={result.message}
          extra={[
            <Button key="p" icon={<PrinterOutlined />} onClick={() => printAfter(false)}>In phiếu nhập</Button>,
            <Button key="l" icon={<QrcodeOutlined />} onClick={() => printAfter(true)}>In tem QR dán thiết bị</Button>,
            <Button key="n" type="primary" onClick={() => { setResult(null); setRows([]); setRowErrors({}); form.resetFields(); form.setFieldsValue({ ngayNhap: dayjs() }); }}>Lập phiếu mới</Button>,
            <Button key="c" onClick={onClose}>Đóng</Button>,
          ]} />
      ) : (
        <>
          <Form form={form} layout="vertical" className="doc-form">
            <Row gutter={12}>
              <Col xs={24} md={10}><Form.Item name="nhaCungCapId" label="Nhà cung cấp" rules={[{ required: true, message: 'Chọn nhà cung cấp' }]}>
                <Select showSearch filterOption={selectFilter} placeholder="Chọn nhà cung cấp" options={suppliers.map((s) => ({ value: s.id, label: s.tenNcc }))} /></Form.Item></Col>
              <Col xs={12} md={5}><Form.Item name="ngayNhap" label="Ngày nhập" rules={[{ required: true, message: 'Chọn ngày' }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs(), 'day')} /></Form.Item></Col>
              <Col xs={12} md={5}><Form.Item name="soChungTu" label="Số hóa đơn / hợp đồng"><Input placeholder="HĐ 0012345" /></Form.Item></Col>
              <Col xs={24} md={4}><Form.Item name="nguoiGiao" label="Người giao hàng"><Input /></Form.Item></Col>
              <Col xs={24}><Form.Item name="ghiChu" label="Ghi chú"><Input placeholder="VD: Nhập theo kế hoạch mua sắm quý IV" /></Form.Item></Col>
            </Row>
          </Form>
          {generalErrors.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message={generalErrors.join(' · ')} />}
          <Card size="small" className="scan-big" style={{ marginBottom: 12 }}>
            <Tabs items={[
              { key: 'scan', label: 'Quét / nhập Serial', children: (
                <Row gutter={[10, 10]}>
                  <Col xs={24} md={14}><Select showSearch filterOption={selectFilter} placeholder="1. Chọn model thiết bị" style={{ width: '100%' }} size="large"
                    value={modelId} onChange={setModelId}
                    options={activeModels.map((m) => ({ value: m.id, label: `${m.tenModel} · BH ${m.soThangBaoHanh || 0} tháng · ${fmtMoney(m.donGia)}` }))} /></Col>
                  <Col xs={24} md={10}><Input size="large" placeholder="Vị trí kệ (VD: Kệ A1)" value={viTri} onChange={(e) => setViTri(e.target.value)} /></Col>
                  <Col xs={24}><ScanInput onScan={addSerial} placeholder="2. Quét mã vạch Serial trên hộp thiết bị (hoặc gõ rồi Enter)" disabled={!modelId} autoFocus={false} /></Col>
                </Row>
              ) },
              { key: 'excel', label: 'Nhập từ file Excel', children: (
                <Row gutter={[10, 10]} align="middle">
                  <Col xs={24} md={16}>
                    <Upload.Dragger accept=".xlsx,.csv" showUploadList={false} beforeUpload={importFile} multiple={false}>
                      <p className="ant-upload-drag-icon"><CloudUploadOutlined /></p>
                      <p className="ant-upload-text">Kéo thả hoặc bấm để chọn file packing list của nhà cung cấp (.xlsx / .csv)</p>
                      <p className="ant-upload-hint">Hệ thống tự nhận diện cột Serial, Mã model, Vị trí, Đơn giá, Hạn bảo hành. Hạn bảo hành để trống sẽ tự tính theo model.</p>
                    </Upload.Dragger>
                  </Col>
                  <Col xs={24} md={8}>
                    <Space direction="vertical" style={{ width: '100%' }}>
                      <Button block icon={<DownloadOutlined />} onClick={() => downloadImportTemplate(models)}>Tải file mẫu</Button>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>File không có cột "Mã model" thì dùng model đang chọn ở tab Quét.</Typography.Text>
                    </Space>
                  </Col>
                </Row>
              ) },
            ]} />
          </Card>
          {rows.length > 0 && (
            <div className="summary-strip">
              {Object.entries(byModel).map(([k, v]) => <span key={k}>{k}: <b>{v}</b></span>)}
            </div>
          )}
          <Table size="small" rowKey="key" columns={cols} dataSource={rows} scroll={{ x: 900 }}
            rowClassName={(r) => (rowErrors[r.key] ? 'row-error' : '')}
            pagination={rows.length > 50 ? { pageSize: 50, showSizeChanger: false } : false}
            locale={{ emptyText: 'Chọn model rồi quét Serial, hoặc tải file Excel để thêm thiết bị' }} />
          {rows.length > 0 && <Button danger type="link" onClick={() => Modal.confirm({ title: 'Xóa toàn bộ danh sách?', onOk: () => { setRows([]); setRowErrors({}); }, okText: 'Xóa', cancelText: 'Hủy' })}>Xóa toàn bộ danh sách</Button>}
        </>
      )}
    </Drawer>
  );
}

/* ===================================================================== Chi tiet */
function DetailDrawer({ id, onClose, onChanged }) {
  const [d, setD] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const { can } = useAuth();
  const notify = useNotify();
  const isMobile = useIsMobile();
  useEffect(() => {
    setD(null);
    if (id) api.get(`/phieu-nhap/${id}`).then((r) => setD(r.data)).catch((e) => notify.err(e));
  }, [id, notify]);
  const huy = async () => {
    try {
      const r = await api.post(`/phieu-nhap/${id}/huy`, { lyDo: reason });
      notify.ok(r.data.message);
      setCancelOpen(false);
      onChanged();
      onClose();
    } catch (e) { notify.err(e); }
  };
  return (
    <Drawer open={!!id} onClose={onClose} width={isMobile ? '100%' : 820} title={d ? `Phiếu nhập ${d.maPhieu}` : 'Phiếu nhập'} destroyOnHidden loading={!d}
      extra={d && <Space wrap>
        <Button icon={<PrinterOutlined />} onClick={() => printPhieuNhap(d)}>In phiếu</Button>
        <Button icon={<QrcodeOutlined />} onClick={() => printLabels(d.thietBi.filter((x) => x.trangThai !== 'DA_HUY'))}>In tem</Button>
        {can(...QUAN_LY) && d.trangThai !== 'DA_HUY' && <Button danger icon={<StopOutlined />} onClick={() => { setReason(''); setCancelOpen(true); }}>Hủy phiếu</Button>}
      </Space>}>
      {d && (
        <div className="fade-in">
          {d.trangThai === 'DA_HUY' && <Alert type="error" showIcon style={{ marginBottom: 12 }} message="Phiếu đã bị hủy" description={d.lyDoHuy} />}
          <Descriptions bordered size="small" column={isMobile ? 1 : 2}>
            <Descriptions.Item label="Số phiếu"><Mono>{d.maPhieu}</Mono></Descriptions.Item>
            <Descriptions.Item label="Ngày nhập">{fmtDate(d.ngayNhap)}</Descriptions.Item>
            <Descriptions.Item label="Nhà cung cấp" span={isMobile ? 1 : 2}>{d.tenNhaCungCap}</Descriptions.Item>
            <Descriptions.Item label="Số hóa đơn">{d.soChungTu || '—'}</Descriptions.Item>
            <Descriptions.Item label="Người giao">{d.nguoiGiao || '—'}</Descriptions.Item>
            <Descriptions.Item label="Người lập">{d.nguoiTao}</Descriptions.Item>
            <Descriptions.Item label="Tổng giá trị"><b>{fmtMoney(d.tongGiaTri)}</b></Descriptions.Item>
            {d.ghiChu && <Descriptions.Item label="Ghi chú" span={2}>{d.ghiChu}</Descriptions.Item>}
          </Descriptions>
          <div className="section-title">Danh sách thiết bị ({d.soLuong})</div>
          <Table size="small" rowKey={(r) => r.id || r.serialNumber} dataSource={d.thietBi} scroll={{ x: 700 }} pagination={{ pageSize: 20, size: 'small' }}
            columns={[
              { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
              { title: 'Thiết bị', dataIndex: 'tenThietBi', render: (v, r) => r.tenModel || v },
              { title: 'Vị trí', dataIndex: 'viTriKho' },
              { title: 'Giá', dataIndex: 'giaNhap', align: 'right', render: fmtMoney },
              { title: 'Hiện tại', dataIndex: 'trangThai', render: (v) => <StatusTag value={v} /> },
            ]} />
        </div>
      )}
      <Modal open={cancelOpen} title="Hủy phiếu nhập" onCancel={() => setCancelOpen(false)} onOk={huy} okText="Xác nhận hủy" okButtonProps={{ danger: true, disabled: !reason.trim() }} cancelText="Không">
        <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="Chỉ hủy được khi toàn bộ thiết bị của phiếu còn trong kho và chưa phát sinh nghiệp vụ. Thiết bị sẽ được gỡ khỏi hệ thống; chứng từ và nhật ký vẫn được lưu để đối chiếu." />
        <Input.TextArea rows={3} placeholder="Lý do hủy (bắt buộc), VD: Nhập nhầm nhà cung cấp" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </Drawer>
  );
}

/* ===================================================================== Danh sach */
export default function PhieuNhap() {
  const { params } = useNav();
  const notify = useNotify();
  const [rows, setRows] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(!!params.tao);
  const [detailId, setDetailId] = useState(null);
  const [q, setQ] = useState('');
  const [ncc, setNcc] = useState(null);
  const [range, setRange] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [a, b, c] = await Promise.all([api.get('/phieu-nhap'), api.get('/nha-cung-cap'), api.get('/model-thiet-bi')]);
      setRows(a.data); setSuppliers(b.data); setModels(c.data);
    } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const filtered = rows.filter((r) => {
    const okQ = match(q, r.maPhieu, r.tenNhaCungCap, r.soChungTu, r.nguoiTao, r.ghiChu);
    const okN = !ncc || r.nhaCungCapId === ncc;
    const okD = !range || (dayjs(r.ngayNhap).isAfter(range[0].subtract(1, 'day'), 'day') && dayjs(r.ngayNhap).isBefore(range[1].add(1, 'day'), 'day'));
    return okQ && okN && okD;
  });
  const total = filtered.filter((r) => r.trangThai !== 'DA_HUY').reduce((s, r) => ({ sl: s.sl + Number(r.soLuong || 0), gt: s.gt + Number(r.tongGiaTri || 0) }), { sl: 0, gt: 0 });

  const exportList = () => exportExcel({
    filename: 'Danh_sach_phieu_nhap.xlsx', title: 'DANH SÁCH PHIẾU NHẬP KHO', sheet: 'Phiếu nhập',
    columns: [{ title: 'Số phiếu', key: 'maPhieu', width: 16 }, { title: 'Ngày nhập', key: 'ngayNhap', type: 'date', width: 12 },
      { title: 'Nhà cung cấp', key: 'tenNhaCungCap', width: 40 }, { title: 'Số HĐ', key: 'soChungTu', width: 18 },
      { title: 'Số lượng', key: 'soLuong', type: 'number', width: 10 }, { title: 'Giá trị', key: 'tongGiaTri', type: 'money', width: 16 },
      { title: 'Người lập', key: 'nguoiTao', width: 26 }, { title: 'Trạng thái', render: (r) => (r.trangThai === 'DA_HUY' ? 'Đã hủy' : 'Hoàn thành'), width: 12 }],
    rows: filtered, totals: { soLuong: total.sl, tongGiaTri: total.gt, tenNhaCungCap: 'TỔNG CỘNG' },
  });

  return (
    <div>
      <PageHeader icon={<ImportOutlined />} title="Phiếu nhập kho" subtitle={`Phiếu tự động từ lô hàng + phiếu nhập thủ công (hàng không báo trước) · ${filtered.length} phiếu · ${fmtNum(total.sl)} thiết bị · ${fmtMoney(total.gt)}`}
        extra={<>
          <Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button>
          <Button icon={<DownloadOutlined />} onClick={exportList}>Excel</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Lập phiếu nhập</Button>
        </>} />
      <Card className="toolbar">
        <Row gutter={[10, 10]}>
          <Col xs={24} md={9}><Input allowClear prefix={<SearchOutlined />} placeholder="Số phiếu, nhà cung cấp, số hóa đơn..." value={q} onChange={(e) => setQ(e.target.value)} /></Col>
          <Col xs={24} md={8}><Select allowClear showSearch filterOption={selectFilter} placeholder="Nhà cung cấp" style={{ width: '100%' }} value={ncc} onChange={setNcc}
            options={suppliers.map((s) => ({ value: s.id, label: s.tenNcc }))} /></Col>
          <Col xs={24} md={7}><DatePicker.RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" value={range} onChange={setRange} placeholder={['Từ ngày', 'Đến ngày']} /></Col>
        </Row>
      </Card>
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={filtered} loading={loading} onRowClick={(r) => setDetailId(r.id)}
          columns={[
            { title: 'Số phiếu', dataIndex: 'maPhieu', render: (v) => <Mono>{v}</Mono> },
            { title: 'Ngày nhập', dataIndex: 'ngayNhap', render: fmtDate, sorter: (a, b) => String(a.ngayNhap).localeCompare(String(b.ngayNhap)) },
            { title: 'Nhà cung cấp', dataIndex: 'tenNhaCungCap', ellipsis: true },
            { title: 'Số HĐ', dataIndex: 'soChungTu', render: (v) => v || '—' },
            { title: 'SL', dataIndex: 'soLuong', align: 'right', render: fmtNum, sorter: (a, b) => a.soLuong - b.soLuong },
            { title: 'Giá trị', dataIndex: 'tongGiaTri', align: 'right', render: fmtMoney, sorter: (a, b) => Number(a.tongGiaTri) - Number(b.tongGiaTri) },
            { title: 'Người lập', dataIndex: 'nguoiTao', ellipsis: true, render: (v) => (v || '').replace(/\s*\(.*\)$/, '') },
            { title: 'Trạng thái', dataIndex: 'trangThai', render: (v) => <DocTag value={v} /> },
          ]}
          mobileRender={(r) => (<>
            <div className="m-title"><b><Mono>{r.maPhieu}</Mono></b><DocTag value={r.trangThai} /></div>
            <MRow label="Ngày">{fmtDate(r.ngayNhap)}</MRow>
            <MRow label="NCC">{r.tenNhaCungCap}</MRow>
            <MRow label="Số lượng"><b>{fmtNum(r.soLuong)}</b> · {fmtMoney(r.tongGiaTri)}</MRow>
          </>)} />
      </Card>
      <CreateDrawer open={creating} onClose={() => setCreating(false)} onDone={load} suppliers={suppliers} models={models} />
      <DetailDrawer id={detailId} onClose={() => setDetailId(null)} onChanged={load} />
    </div>
  );
}
