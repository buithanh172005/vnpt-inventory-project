import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Drawer, Form, Input, Modal, Progress, Row, Select, Statistic, Table, Tabs, Tag } from 'antd';
import { AuditOutlined, CheckCircleOutlined, DownloadOutlined, PlayCircleOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import api from '../api/client';
import { useNotify } from '../context';
import { DataView, MRow, Mono, PageHeader, useIsMobile } from '../components/common';
import { ScanInput } from '../components/Scanner';
import { beep, fmtDate, fmtDateTime } from '../utils/format';
import { exportExcel } from '../utils/excel';

const KQ = { KHOP: { label: 'Khớp', color: 'green' }, THIEU: { label: 'Thiếu', color: 'red' }, THUA: { label: 'Thừa / lệch', color: 'orange' }, DA_QUET: { label: 'Đã quét', color: 'default' } };

function Session({ id, onClose, onChanged }) {
  const [d, setD] = useState(null);
  const [feed, setFeed] = useState([]);
  const notify = useNotify();
  const isMobile = useIsMobile();

  const load = useCallback(async () => {
    try { setD((await api.get(`/kiem-ke/${id}`)).data); } catch (e) { notify.err(e); }
  }, [id, notify]);
  useEffect(() => { setD(null); setFeed([]); if (id) load(); }, [id, load]);

  const scan = async (serial) => {
    try {
      const r = (await api.post(`/kiem-ke/${id}/quet`, { serial })).data;
      beep(r.ketQua === 'KHOP');
      setFeed((f) => [{ ...r, t: Date.now() }, ...f].slice(0, 50));
      if (r.ketQua !== 'DA_QUET') {
        setD((old) => old && ({ ...old, daQuetKhop: old.daQuetKhop + (r.ketQua === 'KHOP' ? 1 : 0),
          chiTiet: [{ id: `n${Date.now()}`, serialNumber: r.serialNumber, ketQua: r.ketQua, ghiChu: r.ketQua === 'THUA' ? r.thongBao : null, tenThietBi: r.thietBi?.tenModel || r.thietBi?.tenThietBi, thoiGianQuet: new Date().toISOString() }, ...old.chiTiet] }));
      }
    } catch (e) { beep(false); notify.err(e); }
  };

  const finish = () => Modal.confirm({
    title: 'Chốt kết quả kiểm kê?', centered: true, okText: 'Chốt kiểm kê', cancelText: 'Quét tiếp',
    content: `Đã quét khớp ${d.daQuetKhop}/${d.soSachHienTai} thiết bị. Những thiết bị chưa quét sẽ được ghi nhận THIẾU. Không thể quét thêm sau khi chốt.`,
    onOk: async () => {
      try { notify.ok((await api.post(`/kiem-ke/${id}/hoan-thanh`)).data.message); load(); onChanged(); } catch (e) { notify.err(e); }
    },
  });

  if (!id) return null;
  const p = d?.phieu;
  const done = p?.trangThai === 'HOAN_THANH';
  const pct = d ? Math.round((d.daQuetKhop / Math.max(1, d.soSachHienTai)) * 100) : 0;
  const by = (k) => (d?.chiTiet || []).filter((x) => x.ketQua === k);
  const cols = [
    { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
    { title: 'Thiết bị', dataIndex: 'tenThietBi', render: (v) => v || '—' },
    { title: 'Vị trí', dataIndex: 'viTriKho', render: (v) => v || '—' },
    { title: 'Ghi chú', dataIndex: 'ghiChu', render: (v) => v || '' },
    { title: 'Thời gian', dataIndex: 'thoiGianQuet', render: fmtDateTime },
  ];
  const exportResult = () => exportExcel({ filename: `Kiem_ke_${p.maPhieu}.xlsx`, title: `BIÊN BẢN KIỂM KÊ ${p.maPhieu}`,
    subtitle: `Ngày ${fmtDate(p.ngayKiemKe)} · Phạm vi: ${p.phamVi || 'Toàn kho'} · Sổ sách ${p.soLuongSoSach}, khớp ${p.soLuongKhop}, thiếu ${p.soLuongThieu}, thừa ${p.soLuongThua}`,
    columns: [{ title: 'Kết quả', render: (r) => KQ[r.ketQua]?.label, width: 12 }, { title: 'Serial', key: 'serialNumber', width: 24 },
      { title: 'Thiết bị', key: 'tenThietBi', width: 34 }, { title: 'Vị trí', key: 'viTriKho', width: 12 }, { title: 'Ghi chú', key: 'ghiChu', width: 40 }],
    rows: d.chiTiet });

  return (
    <Drawer open={!!id} onClose={onClose} width={isMobile ? '100%' : 980} loading={!d} destroyOnHidden
      title={p ? `Kiểm kê ${p.maPhieu} · ${p.phamVi || 'Toàn kho'}` : 'Kiểm kê'}
      extra={d && (done ? <Button icon={<DownloadOutlined />} onClick={exportResult}>Xuất biên bản Excel</Button>
        : <Button type="primary" icon={<CheckCircleOutlined />} onClick={finish}>Chốt kiểm kê</Button>)}>
      {d && (
        <div className="fade-in">
          <Row gutter={[12, 12]} align="middle" style={{ marginBottom: 14 }}>
            <Col xs={24} md={6} style={{ textAlign: 'center' }}>
              <Progress type="circle" percent={pct} size={110} format={() => <span style={{ fontSize: 18 }}>{d.daQuetKhop}<br /><span className="muted">/ {d.soSachHienTai}</span></span>} />
            </Col>
            <Col xs={8} md={6}><Statistic title="Sổ sách" value={done ? p.soLuongSoSach : d.soSachHienTai} /></Col>
            <Col xs={8} md={6}><Statistic title="Khớp" value={d.daQuetKhop} valueStyle={{ color: '#16a34a' }} /></Col>
            <Col xs={8} md={6}><Statistic title={done ? 'Thiếu / Thừa' : 'Thừa / lệch'} value={done ? `${p.soLuongThieu} / ${p.soLuongThua}` : by('THUA').length} valueStyle={{ color: '#dc2626' }} /></Col>
          </Row>
          {!done ? (
            <>
              <Card size="small" className="scan-big" style={{ marginBottom: 12 }}>
                <ScanInput onScan={scan} placeholder="Quét lần lượt Serial / tem QR các thiết bị trên kệ" />
              </Card>
              <div className="section-title">Kết quả quét gần nhất</div>
              <div className="scan-feed">
                {!feed.length && <Alert type="info" showIcon message="Bắt đầu quét. Mỗi mã sẽ được đối chiếu ngay với sổ sách: xanh = khớp, đỏ = lệch." />}
                {feed.map((f) => (
                  <div key={f.t} className={`scan-chip ${f.ketQua === 'KHOP' ? 'ok' : f.ketQua === 'THUA' ? 'bad' : ''}`}>
                    <span><Mono>{f.serialNumber}</Mono> <span className="muted">{f.thietBi?.tenModel || ''}</span></span>
                    <span><Tag color={KQ[f.ketQua]?.color}>{KQ[f.ketQua]?.label}</Tag><span className="muted">{f.ketQua !== 'KHOP' ? f.thongBao : ''}</span></span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Tabs items={[
              { key: 'THIEU', label: `Thiếu (${by('THIEU').length})`, children: <Table size="small" rowKey="id" dataSource={by('THIEU')} columns={cols} scroll={{ x: 640 }} /> },
              { key: 'THUA', label: `Thừa / lệch (${by('THUA').length})`, children: <Table size="small" rowKey="id" dataSource={by('THUA')} columns={cols} scroll={{ x: 640 }} /> },
              { key: 'KHOP', label: `Khớp (${by('KHOP').length})`, children: <Table size="small" rowKey="id" dataSource={by('KHOP')} columns={cols} scroll={{ x: 640 }} /> },
            ]} />
          )}
        </div>
      )}
    </Drawer>
  );
}

export default function KiemKe() {
  const notify = useNotify();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viTri, setViTri] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try { setRows((await api.get('/kiem-ke')).data); } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  useEffect(() => {
    load();
    api.get('/thiet-bi/tuy-chon').then((r) => setViTri(r.data.viTri)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = async (v) => {
    try {
      const r = (await api.post('/kiem-ke', v)).data;
      notify.ok(r.message);
      setCreating(false);
      load();
      setOpenId(r.id);
    } catch (e) { notify.err(e); }
  };

  return (
    <div>
      <PageHeader icon={<AuditOutlined />} title="Kiểm kê kho" subtitle="Quét mã thực tế trên kệ - hệ thống tự đối chiếu với sổ sách và lập biên bản chênh lệch"
        extra={<><Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setCreating(true); }}>Mở đợt kiểm kê</Button></>} />
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={rows} loading={loading} onRowClick={(r) => setOpenId(r.id)}
          columns={[
            { title: 'Số phiếu', dataIndex: 'maPhieu', render: (v) => <Mono>{v}</Mono> },
            { title: 'Ngày', dataIndex: 'ngayKiemKe', render: fmtDate },
            { title: 'Phạm vi', dataIndex: 'phamVi', render: (v) => v || 'Toàn kho' },
            { title: 'Trạng thái', dataIndex: 'trangThai', render: (v) => (v === 'DANG_KIEM' ? <Tag color="processing" icon={<PlayCircleOutlined />}>Đang kiểm</Tag> : <Tag color="green">Hoàn thành</Tag>) },
            { title: 'Sổ sách', dataIndex: 'soLuongSoSach', align: 'right' },
            { title: 'Khớp', dataIndex: 'soLuongKhop', align: 'right', render: (v) => v ?? '—' },
            { title: 'Thiếu', dataIndex: 'soLuongThieu', align: 'right', render: (v) => (v ? <Tag color="red">{v}</Tag> : v ?? '—') },
            { title: 'Thừa', dataIndex: 'soLuongThua', align: 'right', render: (v) => (v ? <Tag color="orange">{v}</Tag> : v ?? '—') },
            { title: 'Người thực hiện', dataIndex: 'nguoiTao', render: (v) => (v || '').replace(/\s*\(.*\)$/, '') },
          ]}
          mobileRender={(r) => (<>
            <div className="m-title"><b><Mono>{r.maPhieu}</Mono></b>{r.trangThai === 'DANG_KIEM' ? <Tag color="processing">Đang kiểm</Tag> : <Tag color="green">Hoàn thành</Tag>}</div>
            <MRow label="Phạm vi">{r.phamVi || 'Toàn kho'}</MRow><MRow label="Ngày">{fmtDate(r.ngayKiemKe)}</MRow>
            <MRow label="Kết quả">{r.trangThai === 'HOAN_THANH' ? `${r.soLuongKhop}/${r.soLuongSoSach} khớp · thiếu ${r.soLuongThieu} · thừa ${r.soLuongThua}` : `Sổ sách ${r.soLuongSoSach}`}</MRow></>)} />
      </Card>
      <Modal open={creating} title="Mở đợt kiểm kê" onCancel={() => setCreating(false)} onOk={() => form.submit()} okText="Bắt đầu kiểm kê" cancelText="Hủy">
        <Form form={form} layout="vertical" onFinish={create}>
          <Form.Item name="phamVi" label="Phạm vi kiểm kê" extra="Để trống = kiểm kê toàn bộ kho. Nên kiểm theo từng kệ để nhanh và chính xác.">
            <Select allowClear placeholder="Toàn kho" options={viTri.map((x) => ({ value: x, label: x }))} />
          </Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú"><Input placeholder="VD: Kiểm kê định kỳ cuối quý" /></Form.Item>
        </Form>
      </Modal>
      <Session id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </div>
  );
}
