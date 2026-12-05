import { useEffect, useState } from 'react';
import { Alert, AutoComplete, Button, Card, Col, DatePicker, Drawer, Empty, Form, Input, InputNumber, Modal, Row, Segmented, Select, Space, Steps, Tag, Tooltip } from 'antd';
import { CheckOutlined, CloseOutlined, DeleteOutlined, ExportOutlined, PlusOutlined, ReloadOutlined, SendOutlined, StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../api/client';
import { KHO, QUAN_LY, useAuth, useNav, useNotify } from '../context';
import { DataView, MRow, Mono, PageHeader, ReqTag, useIsMobile } from '../components/common';
import { REQ_STATUS, fmtDate, fmtDateTime } from '../utils/format';
import { selectFilter } from '../utils/search';
import { guardClose } from '../utils/guard';

function CreateDrawer({ open, onClose, onDone }) {
  const [form] = Form.useForm();
  const [models, setModels] = useState([]);
  const [goiY, setGoiY] = useState({ donVi: [], mucDich: [] });
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();
  const notify = useNotify();
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({ boPhan: user?.boPhan, ngayCan: dayjs().add(1, 'day'), chiTiet: [{ soLuong: 1 }] });
    api.get('/model-thiet-bi').then((r) => setModels(r.data.filter((m) => m.kichHoat))).catch(() => {});
    api.get('/danh-muc/goi-y').then((r) => setGoiY(r.data)).catch(() => {});
  }, [open, form, user]);

  const submit = async (v) => {
    setSaving(true);
    try {
      const r = await api.post('/yeu-cau', { ...v, ngayCan: v.ngayCan ? v.ngayCan.format('YYYY-MM-DD') : null });
      notify.ok(r.data.message);
      onDone();
      onClose();
    } catch (e) { notify.err(e); } finally { setSaving(false); }
  };

  const modelMap = new Map(models.map((m) => [m.id, m]));
  return (
    <Drawer open={open} onClose={() => guardClose(form.isFieldsTouched(), onClose)} width={isMobile ? '100%' : 680} title="Gửi yêu cầu cấp phát thiết bị" destroyOnHidden
      footer={<div style={{ display: 'flex', justifyContent: 'flex-end' }}><Button type="primary" icon={<SendOutlined />} loading={saving} onClick={() => form.submit()}>Gửi yêu cầu</Button></div>}>
      <Alert type="info" showIcon style={{ marginBottom: 14 }} message="Yêu cầu sẽ được gửi tới Trưởng kho để duyệt. Bạn nhận thông báo khi được duyệt và khi thủ kho xuất thiết bị." />
      <Form form={form} layout="vertical" onFinish={submit} className="doc-form">
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="boPhan" label="Bộ phận / đơn vị" rules={[{ required: true, message: 'Nhập đơn vị' }]}>
            <AutoComplete options={(goiY.donVi || []).map((x) => ({ value: x }))} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="mucDich" label="Mục đích" rules={[{ required: true, message: 'Chọn mục đích' }]}>
            <Select options={(goiY.mucDich || []).map((x) => ({ value: x, label: x }))} /></Form.Item></Col>
          <Col xs={24} md={14}><Form.Item name="khachHang" label="Khách hàng / công trình"><Input placeholder="VD: Chung cư ABC - 8 thuê bao FiberVNN" /></Form.Item></Col>
          <Col xs={24} md={10}><Form.Item name="ngayCan" label="Ngày cần"><DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d.isBefore(dayjs(), 'day')} /></Form.Item></Col>
        </Row>
        <div className="section-title" style={{ marginTop: 0 }}>Thiết bị đề nghị cấp</div>
        <Form.List name="chiTiet">
          {(fields, { add, remove }) => (
            <>
              {fields.map((f) => (
                <Row gutter={8} key={f.key} align="top">
                  <Col flex="auto"><Form.Item name={[f.name, 'modelId']} rules={[{ required: true, message: 'Chọn thiết bị' }]}>
                    <Select showSearch filterOption={selectFilter} placeholder="Chọn model" options={models.map((m) => ({ value: m.id, label: `${m.tenModel} (tồn ${m.tonKho})` }))} /></Form.Item></Col>
                  <Col flex="110px"><Form.Item name={[f.name, 'soLuong']} rules={[{ required: true, message: 'SL' }]}><InputNumber min={1} max={500} style={{ width: '100%' }} /></Form.Item></Col>
                  <Col flex="40px"><Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} disabled={fields.length === 1} /></Col>
                  <Form.Item noStyle shouldUpdate>
                    {({ getFieldValue }) => {
                      const line = getFieldValue(['chiTiet', f.name]) || {};
                      const m = modelMap.get(line.modelId);
                      return m && line.soLuong > m.tonKho ? <Col span={24} style={{ marginTop: -10, marginBottom: 8 }}><Tag color="orange">Tồn kho hiện chỉ còn {m.tonKho} - có thể phải chờ nhập bổ sung</Tag></Col> : null;
                    }}
                  </Form.Item>
                </Row>
              ))}
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({ soLuong: 1 })}>Thêm dòng thiết bị</Button>
            </>
          )}
        </Form.List>
        <Form.Item name="ghiChu" label="Ghi chú" style={{ marginTop: 14 }}><Input.TextArea rows={2} /></Form.Item>
      </Form>
    </Drawer>
  );
}

function Progress({ y }) {
  const step = { CHO_DUYET: 1, DA_DUYET: 2, DA_XUAT: 3, TU_CHOI: 1, DA_HUY: 1 }[y.trangThai];
  return (
    <Steps size="small" current={step} status={y.trangThai === 'TU_CHOI' || y.trangThai === 'DA_HUY' ? 'error' : y.trangThai === 'DA_XUAT' ? 'finish' : 'process'}
      items={[{ title: 'Gửi yêu cầu', description: fmtDateTime(y.ngayTao) },
        { title: y.trangThai === 'TU_CHOI' ? 'Từ chối' : y.trangThai === 'DA_HUY' ? 'Đã hủy' : 'Duyệt', description: y.nguoiDuyet ? `${y.nguoiDuyet} · ${fmtDateTime(y.ngayDuyet)}` : '' },
        { title: 'Xuất kho', description: y.maPhieuXuat || '' }]} />
  );
}

export default function YeuCau() {
  const { params, go } = useNav();
  const { user, can } = useAuth();
  const notify = useNotify();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tt, setTt] = useState(can(...QUAN_LY) ? 'CHO_DUYET' : '');
  const [creating, setCreating] = useState(!!params.tao);
  const [action, setAction] = useState(null); // { type, y }
  const [note, setNote] = useState('');

  const load = async () => {
    setLoading(true);
    try { setRows((await api.get('/yeu-cau')).data); } catch (e) { notify.err(e); } finally { setLoading(false); }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const doAction = async () => {
    const { type, y } = action;
    try {
      let r;
      if (type === 'duyet') r = await api.post(`/yeu-cau/${y.id}/duyet`, { ghiChu: note });
      if (type === 'tuChoi') r = await api.post(`/yeu-cau/${y.id}/tu-choi`, { lyDo: note });
      notify.ok(r.data.message);
      setAction(null);
      load();
    } catch (e) { notify.err(e); }
  };
  const huy = (y) => Modal.confirm({ title: `Hủy yêu cầu ${y.maYeuCau}?`, okText: 'Hủy yêu cầu', okButtonProps: { danger: true }, cancelText: 'Không',
    onOk: async () => { try { notify.ok((await api.post(`/yeu-cau/${y.id}/huy`)).data.message); load(); } catch (e) { notify.err(e); } } });

  const counts = rows.reduce((m, r) => ({ ...m, [r.trangThai]: (m[r.trangThai] || 0) + 1 }), {});
  const filtered = rows.filter((r) => !tt || r.trangThai === tt);

  const actions = (y) => (
    <Space wrap onClick={(e) => e.stopPropagation()}>
      {can(...QUAN_LY) && y.trangThai === 'CHO_DUYET' && <>
        <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => { setNote(''); setAction({ type: 'duyet', y }); }}>Duyệt</Button>
        <Button size="small" danger icon={<CloseOutlined />} onClick={() => { setNote(''); setAction({ type: 'tuChoi', y }); }}>Từ chối</Button></>}
      {can(...KHO) && y.trangThai === 'DA_DUYET' && <Button size="small" type="primary" icon={<ExportOutlined />} onClick={() => go('phieu-xuat', { yeuCau: y.id })}>Xuất kho</Button>}
      {(y.nguoiYeuCau === user?.tenDangNhap || can(...QUAN_LY)) && ['CHO_DUYET', 'DA_DUYET'].includes(y.trangThai) &&
        <Tooltip title="Hủy yêu cầu"><Button size="small" icon={<StopOutlined />} onClick={() => huy(y)} /></Tooltip>}
    </Space>
  );

  const lines = (y) => (
    <div style={{ display: 'grid', gap: 4 }}>
      {y.chiTiet.map((c) => (
        <div key={c.modelId} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }}>
          <span>{c.tenModel}</span>
          <span><b>{c.soLuong}</b> {['CHO_DUYET', 'DA_DUYET'].includes(y.trangThai) && <span className={c.tonKho < c.soLuong ? 'ant-typography ant-typography-danger' : 'muted'}>(tồn {c.tonKho})</span>}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <PageHeader icon={<SendOutlined />} title={can('TECHNICIAN') ? 'Yêu cầu cấp phát của tôi' : 'Yêu cầu cấp phát'}
        subtitle="Kỹ thuật viên đề nghị → Trưởng kho duyệt → Thủ kho xuất kho. Mỗi bước đều có thông báo."
        extra={<><Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Gửi yêu cầu</Button></>} />
      <Card className="toolbar seg-scroll">
        <Segmented value={tt} onChange={setTt} style={{ maxWidth: '100%', overflowX: 'auto' }}
          options={[{ value: '', label: `Tất cả (${rows.length})` }, ...Object.entries(REQ_STATUS).map(([k, s]) => ({ value: k, label: `${s.label} (${counts[k] || 0})` }))]} />
      </Card>
      <Card className="panel" styles={{ body: { padding: 0 } }}>
        <DataView dataSource={filtered} loading={loading} emptyText="Không có yêu cầu nào"
          expandable={{ expandedRowRender: (y) => <div style={{ padding: '8px 16px' }}><Progress y={y} />{y.ghiChuDuyet && <Alert style={{ marginTop: 10 }} type={y.trangThai === 'TU_CHOI' ? 'error' : 'success'} message={`Ý kiến duyệt: ${y.ghiChuDuyet}`} />}</div> }}
          columns={[
            { title: 'Mã', dataIndex: 'maYeuCau', render: (v) => <Mono>{v}</Mono> },
            { title: 'Người đề nghị', render: (_, y) => <div><div>{y.hoTenNguoiYeuCau}</div><div className="muted">{y.boPhan}</div></div> },
            { title: 'Mục đích / khách hàng', render: (_, y) => <div style={{ maxWidth: 260 }}><div>{y.mucDich}</div><div className="muted">{y.khachHang}</div></div> },
            { title: 'Thiết bị', width: 280, render: (_, y) => lines(y) },
            { title: 'Cần ngày', dataIndex: 'ngayCan', render: fmtDate },
            { title: 'Trạng thái', dataIndex: 'trangThai', render: (v, y) => <Space direction="vertical" size={2}><ReqTag value={v} />{y.maPhieuXuat && <span className="muted">{y.maPhieuXuat}</span>}{['CHO_DUYET', 'DA_DUYET'].includes(v) && !y.duHang && <Tag color="orange">Thiếu hàng</Tag>}</Space> },
            { title: '', render: (_, y) => actions(y) },
          ]}
          mobileRender={(y) => (<>
            <div className="m-title"><b><Mono>{y.maYeuCau}</Mono></b><ReqTag value={y.trangThai} /></div>
            <MRow label="Người đề nghị">{y.hoTenNguoiYeuCau}</MRow>
            <MRow label="Mục đích">{y.mucDich}</MRow>
            <div style={{ margin: '8px 0', padding: 8, background: '#f8fafc', borderRadius: 8 }}>{lines(y)}</div>
            {y.ghiChuDuyet && <div className="muted" style={{ marginBottom: 6 }}>Ý kiến duyệt: {y.ghiChuDuyet}</div>}
            {actions(y)}
          </>)} />
        {!loading && !filtered.length && tt === 'CHO_DUYET' && <Empty style={{ padding: 24 }} description="Không còn yêu cầu nào chờ duyệt" />}
      </Card>
      <CreateDrawer open={creating} onClose={() => setCreating(false)} onDone={load} />
      <Modal open={!!action} onCancel={() => setAction(null)} onOk={doAction}
        title={action?.type === 'duyet' ? `Duyệt yêu cầu ${action?.y.maYeuCau}` : `Từ chối yêu cầu ${action?.y.maYeuCau}`}
        okText={action?.type === 'duyet' ? 'Duyệt' : 'Từ chối'} cancelText="Hủy"
        okButtonProps={{ danger: action?.type === 'tuChoi', disabled: action?.type === 'tuChoi' && !note.trim() }}>
        {action && (<>
          {lines(action.y)}
          {!action.y.duHang && action.type === 'duyet' && <Alert type="warning" showIcon style={{ marginTop: 10 }} message="Một số thiết bị không đủ tồn kho. Có thể duyệt và xuất từng phần, hoặc chờ nhập bổ sung." />}
          <Input.TextArea style={{ marginTop: 12 }} rows={3} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={action.type === 'duyet' ? 'Ý kiến (không bắt buộc)' : 'Lý do từ chối (bắt buộc)'} />
        </>)}
      </Modal>
    </div>
  );
}
