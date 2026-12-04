import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Row, Segmented, Select, Space, Table, Tabs, Typography } from 'antd';
import { BarChartOutlined, BellOutlined, DownloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api/client';
import { QUAN_LY, useAuth, useNav, useNotify } from '../context';
import { KpiCard, Mono, StatusTag, useIsMobile } from '../components/common';
import { PageHeader } from '../components/common';
import { fmtDate, fmtMoney, fmtNum } from '../utils/format';
import { exportExcel } from '../utils/excel';

const PRESETS = {
  thang: () => [dayjs().startOf('month'), dayjs()],
  thangTruoc: () => [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')],
  quy: () => { const m = Math.floor(dayjs().month() / 3) * 3; return [dayjs().month(m).startOf('month'), dayjs()]; },
  nam: () => [dayjs().startOf('year'), dayjs()],
  '12thang': () => [dayjs().subtract(12, 'month').add(1, 'day'), dayjs()],
};

function NXT() {
  const [preset, setPreset] = useState('thang');
  const [range, setRange] = useState(PRESETS.thang());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  const isMobile = useIsMobile();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData((await api.get('/bao-cao/nhap-xuat-ton', { params: { tuNgay: range[0].format('YYYY-MM-DD'), denNgay: range[1].format('YYYY-MM-DD') } })).data);
    } catch (e) { notify.err(e); } finally { setLoading(false); }
  }, [range, notify]);
  useEffect(() => { load(); }, [load]);

  const cols = [
    { title: 'Nhóm', dataIndex: 'loaiThietBi', width: 110, fixed: isMobile ? undefined : 'left' },
    { title: 'Model thiết bị', dataIndex: 'tenModel', width: 240 },
    { title: 'Tồn đầu kỳ', dataIndex: 'tonDau', align: 'right', render: fmtNum },
    { title: 'Nhập mới', dataIndex: 'nhap', align: 'right', render: (v) => <span style={{ color: '#257de0' }}>{v ? `+${fmtNum(v)}` : 0}</span> },
    { title: 'Thu hồi về kho', dataIndex: 'thuHoi', align: 'right', render: (v) => <span style={{ color: '#0f9488' }}>{v ? `+${fmtNum(v)}` : 0}</span> },
    { title: 'Xuất cấp phát', dataIndex: 'xuat', align: 'right', render: (v) => <span style={{ color: '#c2410c' }}>{v ? `-${fmtNum(v)}` : 0}</span> },
    { title: <span title="Báo hỏng, gửi/nhận bảo hành, thanh lý, hủy phiếu">Biến động khác</span>, dataIndex: 'khac', align: 'right', render: (v) => (v > 0 ? `+${v}` : v) },
    { title: 'Tồn cuối kỳ', dataIndex: 'tonCuoi', align: 'right', render: (v) => <b>{fmtNum(v)}</b> },
    { title: 'Giá trị tồn cuối', dataIndex: 'giaTriTonCuoi', align: 'right', render: fmtMoney },
  ];
  const t = data?.tong || {};
  const doExport = () => exportExcel({
    filename: `Bao_cao_NXT_${range[0].format('YYYYMMDD')}_${range[1].format('YYYYMMDD')}.xlsx`, sheet: 'Nhập-Xuất-Tồn',
    title: 'BÁO CÁO NHẬP - XUẤT - TỒN KHO THIẾT BỊ', subtitle: `Từ ngày ${range[0].format('DD/MM/YYYY')} đến ngày ${range[1].format('DD/MM/YYYY')}`,
    columns: [{ title: 'Nhóm', key: 'loaiThietBi', width: 14 }, { title: 'Mã model', key: 'maModel', width: 16 }, { title: 'Model thiết bị', key: 'tenModel', width: 38 },
      { title: 'Tồn đầu kỳ', key: 'tonDau', type: 'number', width: 12 }, { title: 'Nhập mới', key: 'nhap', type: 'number', width: 12 },
      { title: 'Thu hồi về kho', key: 'thuHoi', type: 'number', width: 14 }, { title: 'Xuất cấp phát', key: 'xuat', type: 'number', width: 14 },
      { title: 'Biến động khác', key: 'khac', type: 'number', width: 14 }, { title: 'Tồn cuối kỳ', key: 'tonCuoi', type: 'number', width: 12 },
      { title: 'Giá trị tồn cuối (VNĐ)', key: 'giaTriTonCuoi', type: 'money', width: 20 }],
    rows: data.dong, totals: { tenModel: 'TỔNG CỘNG', ...t },
  });

  return (
    <>
      <Card className="toolbar">
        <Row gutter={[10, 10]} align="middle">
          <Col xs={24} md={13}>{(() => {
            const opts = [{ value: 'thang', label: 'Tháng này' }, { value: 'thangTruoc', label: 'Tháng trước' }, { value: 'quy', label: 'Quý này' }, { value: 'nam', label: 'Năm nay' }, { value: '12thang', label: '12 tháng' }];
            const on = (v) => { setPreset(v); if (PRESETS[v]) setRange(PRESETS[v]()); };
            return isMobile ? <Select style={{ width: '100%' }} value={preset || undefined} placeholder="Tùy chọn" onChange={on} options={opts} />
              : <Segmented value={preset} onChange={on} options={opts} />;
          })()}</Col>
          <Col xs={24} md={7}><DatePicker.RangePicker style={{ width: '100%' }} format="DD/MM/YYYY" allowClear={false} value={range}
            onChange={(v) => { if (v) { setRange(v); setPreset(''); } }} disabledDate={(d) => d.isAfter(dayjs(), 'day')} /></Col>
          <Col xs={24} md={4}><Button block type="primary" icon={<DownloadOutlined />} onClick={doExport} disabled={!data}>Xuất Excel</Button></Col>
        </Row>
      </Card>
      {data && (
        <Row gutter={[12, 12]} style={{ marginBottom: 14 }} className="stagger">
          <Col xs={12} md={6}><KpiCard title="Tồn đầu kỳ" value={t.tonDau} tone="blue" icon={<BarChartOutlined />} /></Col>
          <Col xs={12} md={6}><KpiCard title="Nhập + thu hồi" value={(t.nhap || 0) + (t.thuHoi || 0)} tone="green" icon={<BarChartOutlined />} foot={`${fmtNum(t.nhap)} nhập mới · ${fmtNum(t.thuHoi)} thu hồi`} /></Col>
          <Col xs={12} md={6}><KpiCard title="Xuất cấp phát" value={t.xuat} tone="amber" icon={<BarChartOutlined />} /></Col>
          <Col xs={12} md={6}><KpiCard title="Tồn cuối kỳ" value={t.tonCuoi} tone="indigo" icon={<BarChartOutlined />} foot={`Giá trị ${fmtMoney(t.giaTriTonCuoi)}`} /></Col>
        </Row>
      )}
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <Table size="middle" rowKey={(r) => r.maModel + r.tenModel} loading={loading} dataSource={data?.dong || []} columns={cols} pagination={false} scroll={{ x: 1100 }}
          summary={() => data && (
            <Table.Summary fixed>
              <Table.Summary.Row style={{ background: '#f6f8fb', fontWeight: 700 }}>
                <Table.Summary.Cell index={0} colSpan={2}>TỔNG CỘNG</Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">{fmtNum(t.tonDau)}</Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">+{fmtNum(t.nhap)}</Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">+{fmtNum(t.thuHoi)}</Table.Summary.Cell>
                <Table.Summary.Cell index={5} align="right">-{fmtNum(t.xuat)}</Table.Summary.Cell>
                <Table.Summary.Cell index={6} align="right">{t.khac}</Table.Summary.Cell>
                <Table.Summary.Cell index={7} align="right">{fmtNum(t.tonCuoi)}</Table.Summary.Cell>
                <Table.Summary.Cell index={8} align="right">{fmtMoney(t.giaTriTonCuoi)}</Table.Summary.Cell>
              </Table.Summary.Row>
            </Table.Summary>
          )} />
      </Card>
      <Typography.Paragraph type="secondary" style={{ fontSize: 12.5 }}>
        Công thức: Tồn cuối = Tồn đầu + Nhập mới + Thu hồi về kho − Xuất cấp phát ± Biến động khác (báo hỏng, gửi/nhận bảo hành, thanh lý, hủy chứng từ).
        Số liệu tính tự động từ nhật ký giao dịch, không cần nhập tay.
      </Typography.Paragraph>
    </>
  );
}

function BaoHanh() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const notify = useNotify();
  useEffect(() => {
    setLoading(true);
    api.get('/bao-cao/bao-hanh', { params: { soNgay: days } }).then((r) => setData(r.data)).catch((e) => notify.err(e)).finally(() => setLoading(false));
  }, [days, notify]);
  const cols = [
    { title: 'Serial', dataIndex: 'serialNumber', render: (v) => <Mono>{v}</Mono> },
    { title: 'Thiết bị', render: (_, r) => r.tenModel || r.tenThietBi },
    { title: 'Trạng thái', dataIndex: 'trangThai', render: (v) => <StatusTag value={v} /> },
    { title: 'Người giữ / vị trí', render: (_, r) => r.nguoiDangGiu || r.viTriKho || '—' },
    { title: 'Hạn BH', dataIndex: 'hanBaoHanh', render: fmtDate },
    { title: 'Còn lại', dataIndex: 'soNgayConBaoHanh', align: 'right', render: (v) => <span style={{ color: v < 0 ? '#dc2626' : '#d97706' }}>{v < 0 ? `quá ${-v} ngày` : `${v} ngày`}</span> },
  ];
  const ex = (rows, name) => exportExcel({ filename: `${name}.xlsx`, title: name.replace(/_/g, ' ').toUpperCase(), rows, columns: [
    { title: 'Serial', key: 'serialNumber', width: 22 }, { title: 'Thiết bị', render: (r) => r.tenModel || r.tenThietBi, width: 34 },
    { title: 'Trạng thái', key: 'tenTrangThai', width: 16 }, { title: 'Người giữ', key: 'nguoiDangGiu', width: 22 }, { title: 'Đơn vị', key: 'donViSuDung', width: 24 },
    { title: 'Vị trí', key: 'viTriKho', width: 10 }, { title: 'Hạn BH', key: 'hanBaoHanh', type: 'date', width: 12 }, { title: 'Nhà cung cấp', key: 'tenNhaCungCap', width: 34 }] });
  return (
    <>
      <Card className="toolbar">
        <Space wrap><span>Sắp hết hạn trong:</span>
          <Segmented value={days} onChange={setDays} options={[{ value: 30, label: '30 ngày' }, { value: 60, label: '60 ngày' }, { value: 90, label: '90 ngày' }]} /></Space>
      </Card>
      <Card className="panel" title={`Sắp hết bảo hành (${data?.sapHetHan?.length ?? 0})`} extra={<Button size="small" icon={<DownloadOutlined />} disabled={!data} onClick={() => ex(data.sapHetHan, 'Thiet_bi_sap_het_bao_hanh')}>Excel</Button>}>
        <Table size="small" rowKey="id" loading={loading} dataSource={data?.sapHetHan || []} columns={cols} scroll={{ x: 760 }} pagination={{ pageSize: 10 }} />
      </Card>
      <Card className="panel" title={`Đã hết bảo hành trong 12 tháng qua (${data?.tongDaHetHan ?? data?.daHetHan?.length ?? 0}${data && data.tongDaHetHan > data.daHetHan.length ? `, hiển thị ${data.daHetHan.length} gần nhất` : ''})`} extra={<Button size="small" icon={<DownloadOutlined />} disabled={!data} onClick={() => ex(data.daHetHan, 'Thiet_bi_het_bao_hanh')}>Excel</Button>}>
        <Table size="small" rowKey="id" loading={loading} dataSource={data?.daHetHan || []} columns={cols} scroll={{ x: 760 }} pagination={{ pageSize: 10 }} />
      </Card>
    </>
  );
}

export default function BaoCao() {
  const { params } = useNav();
  const { can } = useAuth();
  const notify = useNotify();
  const [tab, setTab] = useState(params.tab || 'nxt');
  const scan = async () => {
    try { notify.ok((await api.post('/bao-cao/quet-canh-bao')).data.message); } catch (e) { notify.err(e); }
  };
  return (
    <div>
      <PageHeader icon={<BarChartOutlined />} title="Báo cáo" subtitle="Số liệu tự tổng hợp từ chứng từ và nhật ký - xuất Excel đúng định dạng nộp báo cáo"
        extra={can(...QUAN_LY) && <Button icon={<BellOutlined />} onClick={scan}>Quét cảnh báo ngay</Button>} />
      <Alert type="info" showIcon closable style={{ marginBottom: 14 }}
        message="Hệ thống tự quét cảnh báo lúc 7:00 hằng ngày (bảo hành sắp hết, tồn dưới định mức, thiết bị hỏng, yêu cầu tồn đọng) và gửi vào chuông thông báo của người phụ trách." />
      <Tabs activeKey={tab} onChange={setTab} items={[
        { key: 'nxt', label: 'Nhập - Xuất - Tồn', children: <NXT /> },
        { key: 'bao-hanh', label: 'Bảo hành', children: <BaoHanh /> },
      ]} />
    </div>
  );
}
