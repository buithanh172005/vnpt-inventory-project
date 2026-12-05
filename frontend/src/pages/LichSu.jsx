import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Card, Col, DatePicker, Input, Row, Select } from 'antd';
import { DownloadOutlined, HistoryOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../api/client';
import { useNotify } from '../context';
import { DataView, MRow, Mono, PageHeader, StatusTag, TxTag } from '../components/common';
import DeviceDrawer from '../components/DeviceDrawer';
import { TX_TYPES, fmtDateTime, fmtNum } from '../utils/format';
import { exportExcel } from '../utils/excel';

export default function LichSu() {
  const notify = useNotify();
  const [q, setQ] = useState('');
  const [qd, setQd] = useState('');
  const [loai, setLoai] = useState('');
  const [range, setRange] = useState(null);
  const [page, setPage] = useState({ current: 1, pageSize: 20 });
  const [data, setData] = useState({ content: [], totalElements: 0 });
  const [loading, setLoading] = useState(false);
  const [device, setDevice] = useState(null);

  useEffect(() => { const t = setTimeout(() => setQd(q), 350); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setPage((p) => (p.current === 1 ? p : { ...p, current: 1 })); }, [qd, loai, range]);

  const params = useCallback((p, size) => ({ q: qd, loai, tuNgay: range?.[0]?.format('YYYY-MM-DD'), denNgay: range?.[1]?.format('YYYY-MM-DD'), page: p, size }), [qd, loai, range]);

  const reqRef = useRef(0);
  const load = useCallback(async () => {
    const id = ++reqRef.current;
    setLoading(true);
    try {
      const r = await api.get('/lich-su', { params: params(page.current - 1, page.pageSize) });
      if (id === reqRef.current) setData(r.data);
    } catch (e) { if (id === reqRef.current) notify.err(e); } finally { if (id === reqRef.current) setLoading(false); }
  }, [params, page, notify]);
  useEffect(() => { load(); }, [load]);

  const exportAll = async () => {
    const hide = notify.message.loading('Đang xuất...', 0);
    try {
      const r = await api.get('/lich-su', { params: params(0, 500) });
      let rows = r.data.content;
      for (let i = 1; i < Math.min(Math.ceil(r.data.totalElements / 500), 20); i++) rows = rows.concat((await api.get('/lich-su', { params: params(i, 500) })).data.content);
      await exportExcel({ filename: 'Nhat_ky_giao_dich.xlsx', title: 'NHẬT KÝ GIAO DỊCH THIẾT BỊ', rows, columns: [
        { title: 'Thời gian', render: (x) => fmtDateTime(x.thoiGian), width: 18 }, { title: 'Nghiệp vụ', render: (x) => TX_TYPES[x.loaiGiaoDich]?.label || x.loaiGiaoDich, width: 16 },
        { title: 'Serial', key: 'serialNumber', width: 22 }, { title: 'Chứng từ', key: 'maPhieu', width: 16 }, { title: 'Nội dung', key: 'ghiChu', width: 60 },
        { title: 'Người thực hiện', key: 'nguoiThucHien', width: 28 }] });
      notify.ok(`Đã xuất ${fmtNum(rows.length)} dòng`);
    } catch (e) { notify.err(e); } finally { hide(); }
  };

  return (
    <div>
      <PageHeader icon={<HistoryOutlined />} title="Nhật ký giao dịch" subtitle={`${fmtNum(data.totalElements)} bản ghi · ghi tự động, không thể sửa / xóa (phục vụ kiểm toán)`}
        extra={<><Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button><Button icon={<DownloadOutlined />} onClick={exportAll}>Excel</Button></>} />
      <Card className="toolbar">
        <Row gutter={[10, 10]}>
          <Col xs={24} md={10}><Input allowClear prefix={<SearchOutlined />} placeholder="Serial, số chứng từ, người thực hiện, nội dung..." value={q} onChange={(e) => setQ(e.target.value)} /></Col>
          <Col xs={24} md={6}><Select allowClear placeholder="Loại nghiệp vụ" style={{ width: '100%' }} value={loai || undefined} onChange={(v) => setLoai(v || '')}
            options={Object.entries(TX_TYPES).map(([k, v]) => ({ value: k, label: v.label }))} /></Col>
          <Col xs={24} md={8}><DatePicker.RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" value={range} onChange={setRange} placeholder={['Từ ngày', 'Đến ngày']} /></Col>
        </Row>
      </Card>
      <Card className={`panel ${loading ? 'is-refreshing' : ''}`} styles={{ body: { padding: 0 } }}>
        <DataView dataSource={data.content} loading={loading && !data.content.length} onRowClick={(r) => r.thietBiId && setDevice(r.thietBiId)}
          pagination={{ current: page.current, pageSize: page.pageSize, total: data.totalElements, onChange: (current, pageSize) => setPage({ current, pageSize }) }}
          columns={[
            { title: 'Thời gian', dataIndex: 'thoiGian', width: 150, render: fmtDateTime },
            { title: 'Nghiệp vụ', dataIndex: 'loaiGiaoDich', render: (v) => <TxTag value={v} /> },
            { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
            { title: 'Chứng từ', dataIndex: 'maPhieu', render: (v) => (v ? <Mono>{v}</Mono> : '—') },
            { title: 'Trạng thái', render: (_, r) => (r.denTrangThai ? <StatusTag value={r.denTrangThai} /> : '—') },
            { title: 'Nội dung', dataIndex: 'ghiChu', ellipsis: true, width: 360 },
            { title: 'Người thực hiện', dataIndex: 'nguoiThucHien' },
          ]}
          mobileRender={(r) => (<>
            <div className="m-title"><TxTag value={r.loaiGiaoDich} /><span className="muted">{fmtDateTime(r.thoiGian)}</span></div>
            <MRow label="Serial"><Mono>{r.serialNumber}</Mono></MRow>
            {r.maPhieu && <MRow label="Chứng từ">{r.maPhieu}</MRow>}
            <div className="muted" style={{ marginTop: 4 }}>{r.ghiChu}</div>
            <div className="muted">{r.nguoiThucHien}</div></>)} />
      </Card>
      <DeviceDrawer id={device} open={!!device} onClose={() => setDevice(null)} />
    </div>
  );
}
