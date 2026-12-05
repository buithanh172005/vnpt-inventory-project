import { useEffect, useState } from 'react';
import { Alert, Button, DatePicker, Descriptions, Drawer, Form, Input, InputNumber, Modal, Select, Skeleton, Space, Timeline, Typography } from 'antd';
import { EditOutlined, PrinterOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api/client';
import { KHO, useAuth, useNotify } from '../context';
import { fmtDate, fmtDateTime, fmtMoney } from '../utils/format';
import { printLabels } from '../utils/print';
import { Mono, StatusTag, TxTag, useIsMobile } from './common';
import { selectFilter } from '../utils/search';
import { guardClose } from '../utils/guard';

function QrImage({ text, size = 120 }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let ok = true;
    import('qrcode').then((m) => m.default.toDataURL(text, { margin: 1, width: size * 2 })).then((u) => ok && setSrc(u));
    return () => { ok = false; };
  }, [text, size]);
  return src ? <img src={src} width={size} height={size} alt={text} className="qr-img" /> : <div style={{ width: size, height: size }} />;
}

function WarrantyText({ days, date }) {
  if (!date) return '—';
  if (days < 0) return <Typography.Text type="danger">{fmtDate(date)} (đã hết {Math.abs(days)} ngày)</Typography.Text>;
  if (days <= 30) return <Typography.Text type="warning">{fmtDate(date)} (còn {days} ngày)</Typography.Text>;
  return <>{fmtDate(date)} <Typography.Text type="secondary">(còn {days} ngày)</Typography.Text></>;
}

/** Ho so thiet bi: thong tin, ma QR, lich su vong doi, chinh sua. */
export default function DeviceDrawer({ id, serial, open, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [models, setModels] = useState([]);
  const [form] = Form.useForm();
  const { can } = useAuth();
  const notify = useNotify();
  const isMobile = useIsMobile();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = id ? await api.get(`/thiet-bi/${id}`) : await api.get('/thiet-bi/tra-cuu', { params: { serial } });
      setData(r.data);
    } catch (e) {
      setError(e.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && (id || serial)) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, id, serial]);

  const startEdit = async () => {
    if (!models.length) {
      try { setModels((await api.get('/model-thiet-bi')).data); } catch { /* bo qua */ }
    }
    form.setFieldsValue({
      tenThietBi: data.tenThietBi, viTriKho: data.viTriKho, giaNhap: data.giaNhap, modelId: data.modelId,
      hanBaoHanh: data.hanBaoHanh ? dayjs(data.hanBaoHanh) : null, ghiChu: data.ghiChu,
    });
    setEditing(true);
  };

  const save = async (v) => {
    try {
      await api.put(`/thiet-bi/${data.id}`, { ...v, hanBaoHanh: v.hanBaoHanh ? v.hanBaoHanh.format('YYYY-MM-DD') : null });
      notify.ok('Đã cập nhật thông tin thiết bị (có ghi nhật ký)');
      setEditing(false);
      load();
      onChanged?.();
    } catch (e) {
      notify.err(e);
    }
  };

  return (
    <Drawer open={open} onClose={onClose} width={isMobile ? '100%' : 560} title="Hồ sơ thiết bị" destroyOnHidden
      extra={data && (
        <Space>
          <Button icon={<PrinterOutlined />} onClick={() => printLabels([data])}>In tem</Button>
          {can(...KHO) && data.trangThai !== 'DA_THANH_LY' && <Button type="primary" icon={<EditOutlined />} onClick={startEdit}>Sửa</Button>}
        </Space>
      )}>
      {loading && <Skeleton active paragraph={{ rows: 10 }} />}
      {error && <Alert type="error" showIcon message={error} />}
      {data && !loading && (
        <div className="fade-in">
          <div className="device-hero">
            <QrImage text={data.serialNumber} />
            <div>
              <div className="device-hero-name">{data.tenModel || data.tenThietBi}</div>
              <div><Mono copy>{data.serialNumber}</Mono></div>
              <div className="muted">{data.maThietBi} · {data.loaiThietBi}</div>
              <div style={{ marginTop: 8 }}><StatusTag value={data.trangThai} /></div>
            </div>
          </div>
          <Descriptions column={1} size="small" bordered className="device-desc">
            {data.nguoiDangGiu && <Descriptions.Item label="Người đang giữ">{data.nguoiDangGiu}</Descriptions.Item>}
            {data.donViSuDung && <Descriptions.Item label="Đơn vị sử dụng">{data.donViSuDung}</Descriptions.Item>}
            <Descriptions.Item label="Vị trí kho">{data.viTriKho || '—'}</Descriptions.Item>
            <Descriptions.Item label="Hãng sản xuất">{data.hangSanXuat || '—'}</Descriptions.Item>
            <Descriptions.Item label="Nhà cung cấp">{data.tenNhaCungCap || '—'}</Descriptions.Item>
            <Descriptions.Item label="Ngày nhập">{fmtDate(data.ngayNhap || data.ngayTao)}</Descriptions.Item>
            <Descriptions.Item label="Giá nhập">{fmtMoney(data.giaNhap)}</Descriptions.Item>
            <Descriptions.Item label="Hạn bảo hành"><WarrantyText days={data.soNgayConBaoHanh} date={data.hanBaoHanh} /></Descriptions.Item>
            {data.ghiChu && <Descriptions.Item label="Ghi chú">{data.ghiChu}</Descriptions.Item>}
          </Descriptions>
          <h3 className="section-title">Vòng đời thiết bị</h3>
          <Timeline
            items={(data.lichSu || []).map((h) => ({
              color: { NHAP_KHO: 'green', XUAT_KHO: 'blue', THU_HOI: 'cyan', BAO_HONG: 'red', GUI_BAO_HANH: 'orange', THANH_LY: 'gray' }[h.loaiGiaoDich] || 'blue',
              children: (
                <div className="tl-item">
                  <div><TxTag value={h.loaiGiaoDich} /> {h.maPhieu && <Mono>{h.maPhieu}</Mono>}</div>
                  <div className="tl-note">{h.ghiChu}</div>
                  <div className="muted">{fmtDateTime(h.thoiGian)} · {h.nguoiThucHien}</div>
                </div>
              ),
            }))}
          />
          {!(data.lichSu || []).length && <Typography.Text type="secondary">Chưa có lịch sử.</Typography.Text>}
        </div>
      )}
      <Modal open={editing} title="Cập nhật thông tin thiết bị" onCancel={() => guardClose(form.isFieldsTouched(), () => setEditing(false))} onOk={() => form.submit()}
        okText="Lưu" cancelText="Hủy" destroyOnHidden>
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          message="Serial và trạng thái không sửa trực tiếp được. Trạng thái chỉ thay đổi qua chứng từ (xuất, thu hồi, bảo hành...)." />
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="modelId" label="Model"><Select showSearch filterOption={selectFilter} allowClear
            options={models.map((m) => ({ value: m.id, label: `${m.maModel} - ${m.tenModel}` }))} /></Form.Item>
          <Form.Item name="tenThietBi" label="Tên thiết bị" rules={[{ required: true, message: 'Nhập tên thiết bị' }]}><Input /></Form.Item>
          <Space.Compact block>
            <Form.Item name="viTriKho" label="Vị trí kho" style={{ flex: 1 }}><Input placeholder="Kệ A1" /></Form.Item>
            <Form.Item name="hanBaoHanh" label="Hạn bảo hành" style={{ flex: 1 }}><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} /></Form.Item>
          </Space.Compact>
          <Form.Item name="giaNhap" label="Giá nhập (VNĐ)"><InputNumber min={0} step={1000} style={{ width: '100%' }}
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} parser={(v) => v.replace(/\./g, '')} /></Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú"><Input.TextArea rows={2} maxLength={500} showCount /></Form.Item>
        </Form>
      </Modal>
    </Drawer>
  );
}

