import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Button, Card, Col, Input, Modal, Row, Segmented, Select, Space, Typography } from 'antd';
import { DatabaseOutlined, DownloadOutlined, EnvironmentOutlined, LoadingOutlined, PrinterOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../api/client';
import { KHO, useAuth, useNav, useNotify } from '../context';
import { DataView, MRow, Mono, PageHeader, StatusTag, useIsMobile } from '../components/common';
import DeviceDrawer from '../components/DeviceDrawer';
import { DEVICE_STATUS, STATUS_ORDER, fmtDate, fmtMoney, fmtNum } from '../utils/format';
import { printLabels } from '../utils/print';
import { exportExcel } from '../utils/excel';
import { selectFilter } from '../utils/search';

export default function ThietBi() {
  const { params } = useNav();
  const { can } = useAuth();
  const notify = useNotify();
  const isMobile = useIsMobile();
  const [filters, setFilters] = useState({ q: '', trangThai: params.trangThai || '', loai: '', modelId: null, viTri: '', baoHanh: false });
  const [qInput, setQInput] = useState('');
  const [page, setPage] = useState({ current: 1, pageSize: 20 });
  const [sort, setSort] = useState({ field: 'ngayTao', dir: 'desc' });
  const [data, setData] = useState({ content: [], totalElements: 0 });
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState({ loai: [], viTri: [] });
  const [models, setModels] = useState([]);
  const [selected, setSelected] = useState([]);
  const [drawerId, setDrawerId] = useState(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveTo, setMoveTo] = useState('');

  useEffect(() => {
    api.get('/thiet-bi/tuy-chon').then((r) => setOptions(r.data)).catch(() => {});
    api.get('/model-thiet-bi').then((r) => setModels(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === qInput ? f : { ...f, q: qInput })), 350);
    return () => clearTimeout(t);
  }, [qInput]);

  const queryParams = useCallback((pageNo, size) => ({
    q: filters.q, trangThai: filters.trangThai, loai: filters.loai, viTri: filters.viTri,
    modelId: filters.modelId || undefined, baoHanhTrongNgay: filters.baoHanh ? 30 : undefined,
    page: pageNo, size, sort: sort.field, dir: sort.dir,
  }), [filters, sort]);

  // Chi nhan ket qua cua lan tim MOI NHAT (bo qua phan hoi cham cua cac lan go truoc)
  const reqRef = useRef(0);
  const load = useCallback(async () => {
    const id = ++reqRef.current;
    setLoading(true);
    try {
      const r = await api.get('/thiet-bi', { params: queryParams(page.current - 1, page.pageSize) });
      if (id === reqRef.current) setData(r.data);
    } catch (e) {
      if (id === reqRef.current) notify.err(e);
    } finally {
      if (id === reqRef.current) setLoading(false);
    }
  }, [queryParams, page, notify]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage((p) => (p.current === 1 ? p : { ...p, current: 1 })); setSelected([]); }, [filters]);

  const setF = (k, v) => setFilters((f) => ({ ...f, [k]: v }));

  const exportAll = async () => {
    const hide = notify.message.loading('Đang chuẩn bị file Excel...', 0);
    try {
      const r = await api.get('/thiet-bi', { params: queryParams(0, 500) });
      let rows = r.data.content;
      const pages = Math.min(Math.ceil(r.data.totalElements / 500), 20);
      for (let i = 1; i < pages; i++) {
        rows = rows.concat((await api.get('/thiet-bi', { params: queryParams(i, 500) })).data.content);
      }
      await exportExcel({
        filename: `Danh_sach_thiet_bi_${new Date().toISOString().slice(0, 10)}.xlsx`, sheet: 'Thiết bị', title: 'DANH SÁCH THIẾT BỊ',
        columns: [
          { title: 'STT', width: 6, render: (_, i) => i + 1 }, { title: 'Mã thiết bị', key: 'maThietBi', width: 14 },
          { title: 'Serial Number', key: 'serialNumber', width: 22 }, { title: 'Tên / Model', key: 'tenThietBi', width: 34 },
          { title: 'Loại', key: 'loaiThietBi', width: 14 }, { title: 'Trạng thái', key: 'tenTrangThai', width: 16 },
          { title: 'Vị trí', key: 'viTriKho', width: 10 }, { title: 'Người giữ', key: 'nguoiDangGiu', width: 20 },
          { title: 'Đơn vị sử dụng', key: 'donViSuDung', width: 24 }, { title: 'Ngày nhập', key: 'ngayNhap', type: 'date', width: 12 },
          { title: 'Hạn BH', key: 'hanBaoHanh', type: 'date', width: 12 }, { title: 'Giá nhập', key: 'giaNhap', type: 'money', width: 14 },
          { title: 'Nhà cung cấp', key: 'tenNhaCungCap', width: 34 },
        ],
        rows,
      });
      notify.ok(`Đã xuất ${fmtNum(rows.length)} thiết bị ra Excel`);
    } catch (e) {
      notify.err(e, 'Không xuất được Excel');
    } finally {
      hide();
    }
  };

  const doMove = async () => {
    try {
      const r = await api.put('/thiet-bi/chuyen-vi-tri', { thietBiIds: selected.map((x) => x.id), viTriKho: moveTo });
      notify.ok(r.data.message);
      setMoveOpen(false);
      setSelected([]);
      load();
    } catch (e) {
      notify.err(e);
    }
  };

  const columns = useMemo(() => [
    { title: 'Serial Number', dataIndex: 'serialNumber', width: 160, sorter: true, fixed: isMobile ? undefined : 'left', render: (v) => <Mono>{v}</Mono> },
    { title: 'Thiết bị', dataIndex: 'tenThietBi', width: 280, sorter: true, render: (v, r) => <div><div style={{ fontWeight: 500 }}>{r.tenModel || v}</div><div className="muted">{r.maThietBi} · {r.loaiThietBi}</div></div> },
    { title: 'Trạng thái', dataIndex: 'trangThai', sorter: true, render: (v) => <StatusTag value={v} /> },
    { title: 'Vị trí / Người giữ', width: 200, render: (_, r) => (r.trangThai === 'DA_CAP_PHAT'
      ? <div><div>{r.nguoiDangGiu}</div><div className="muted">{r.donViSuDung}</div></div>
      : (r.viTriKho || '—')) },
    { title: 'Ngày nhập', dataIndex: 'ngayNhap', sorter: true, render: (v, r) => fmtDate(v || r.ngayTao) },
    { title: 'Hạn bảo hành', dataIndex: 'hanBaoHanh', sorter: true, render: (v, r) => (
      !v ? '—' : <span style={{ color: r.soNgayConBaoHanh < 0 ? '#dc2626' : r.soNgayConBaoHanh <= 30 ? '#d97706' : undefined }}>{fmtDate(v)}</span>) },
    { title: 'Giá nhập', dataIndex: 'giaNhap', sorter: true, align: 'right', render: fmtMoney },
  ], [isMobile]);

  const statusCount = filters.trangThai ? DEVICE_STATUS[filters.trangThai]?.label : 'Tất cả';

  return (
    <div>
      <PageHeader icon={<DatabaseOutlined />} title="Danh sách thiết bị"
        subtitle={`${fmtNum(data.totalElements)} thiết bị · ${statusCount}${filters.baoHanh ? ' · sắp hết bảo hành' : ''}`}
        extra={<>
          <Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button>
          <Button icon={<DownloadOutlined />} onClick={exportAll}>Xuất Excel</Button>
        </>} />

      <Card className="toolbar">
        <Row gutter={[10, 10]}>
          <Col xs={24}>
            {isMobile ? (
              <Select style={{ width: '100%' }} value={filters.trangThai} onChange={(v) => setF('trangThai', v)}
                options={[{ label: 'Tất cả trạng thái', value: '' }, ...STATUS_ORDER.map((k) => ({ value: k, label: DEVICE_STATUS[k].label }))]} />
            ) : (
              <Segmented value={filters.trangThai} onChange={(v) => setF('trangThai', v)}
                options={[{ label: 'Tất cả', value: '' }, ...STATUS_ORDER.map((k) => ({ value: k, label: DEVICE_STATUS[k].label }))]} />
            )}
          </Col>
          <Col xs={24} md={8}><Input allowClear prefix={<SearchOutlined />} placeholder="Tìm không cần dấu, nhiều từ: zte kệ a1, hùng..." value={qInput}
            onChange={(e) => setQInput(e.target.value)} suffix={loading ? <LoadingOutlined style={{ color: '#1060b0' }} /> : <span />} /></Col>
          <Col xs={12} md={4}><Select allowClear placeholder="Loại thiết bị" style={{ width: '100%' }} value={filters.loai || undefined} onChange={(v) => setF('loai', v || '')} options={options.loai.map((x) => ({ value: x, label: x }))} /></Col>
          <Col xs={12} md={5}><Select allowClear showSearch filterOption={selectFilter} placeholder="Model" style={{ width: '100%' }} value={filters.modelId} onChange={(v) => setF('modelId', v || null)} options={models.map((m) => ({ value: m.id, label: m.tenModel }))} /></Col>
          <Col xs={12} md={3}><Select allowClear placeholder="Vị trí" style={{ width: '100%' }} value={filters.viTri || undefined} onChange={(v) => setF('viTri', v || '')} options={options.viTri.map((x) => ({ value: x, label: x }))} /></Col>
          <Col xs={12} md={4}><Button block type={filters.baoHanh ? 'primary' : 'default'} ghost={filters.baoHanh} onClick={() => setF('baoHanh', !filters.baoHanh)}>Sắp hết bảo hành</Button></Col>
        </Row>
      </Card>

      {selected.length > 0 && (
        <Card className="toolbar fade-in" style={{ background: '#eef5fd' }}>
          <Space wrap>
            <Badge count={selected.length} color="#1060b0" />
            <span>thiết bị đã chọn</span>
            <Button icon={<PrinterOutlined />} onClick={() => printLabels(selected)}>In tem QR</Button>
            {can(...KHO) && <Button icon={<EnvironmentOutlined />} onClick={() => { setMoveTo(''); setMoveOpen(true); }}>Chuyển vị trí</Button>}
            <Button type="link" onClick={() => setSelected([])}>Bỏ chọn</Button>
          </Space>
        </Card>
      )}

      <Card className={`panel ${loading ? 'is-refreshing' : ''}`} styles={{ body: { padding: isMobile ? 10 : 0 } }}>
        <DataView
          columns={columns}
          dataSource={data.content}
          loading={loading && !data.content.length}
          onRowClick={(r) => setDrawerId(r.id)}
          rowSelection={{ selectedRowKeys: selected.map((x) => x.id), onChange: (_, rows) => setSelected(rows), preserveSelectedRowKeys: true }}
          pagination={{ current: page.current, pageSize: page.pageSize, total: data.totalElements,
            onChange: (current, pageSize) => setPage({ current, pageSize }) }}
          mobileRender={(r) => (
            <>
              <div className="m-title"><b>{r.tenModel || r.tenThietBi}</b><StatusTag value={r.trangThai} /></div>
              <MRow label="Serial"><Mono>{r.serialNumber}</Mono></MRow>
              {r.trangThai === 'DA_CAP_PHAT' ? <MRow label="Người giữ">{r.nguoiDangGiu}</MRow> : <MRow label="Vị trí">{r.viTriKho}</MRow>}
              <MRow label="Hạn BH">{fmtDate(r.hanBaoHanh)}</MRow>
            </>
          )}
          scrollX={1200}
          onTableChange={(_, __, sorter) => {
            const s = Array.isArray(sorter) ? sorter[0] : sorter;
            const next = s?.order ? { field: s.field, dir: s.order === 'ascend' ? 'asc' : 'desc' } : { field: 'ngayTao', dir: 'desc' };
            setSort((prev) => (prev.field === next.field && prev.dir === next.dir ? prev : next));
          }}
        />
      </Card>

      <DeviceDrawer id={drawerId} open={!!drawerId} onClose={() => setDrawerId(null)} onChanged={load} />

      <Modal open={moveOpen} title={`Chuyển vị trí ${selected.length} thiết bị`} onCancel={() => setMoveOpen(false)} onOk={doMove}
        okButtonProps={{ disabled: !moveTo.trim() }} okText="Chuyển" cancelText="Hủy">
        <Typography.Paragraph type="secondary">Chỉ áp dụng cho thiết bị đang nằm trong kho (trong kho / hỏng). Mỗi thiết bị được ghi nhật ký điều chuyển.</Typography.Paragraph>
        <Select showSearch style={{ width: '100%' }} placeholder="Chọn hoặc gõ vị trí mới (VD: Kệ A3)" value={moveTo || undefined}
          onSearch={(v) => v && setMoveTo(v)} onChange={setMoveTo}
          options={[...new Set([...(options.viTri || []), ...(moveTo ? [moveTo] : [])])].map((x) => ({ value: x, label: x }))} />
      </Modal>
    </div>
  );
}
