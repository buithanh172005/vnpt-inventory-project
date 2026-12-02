import React, { useEffect, useMemo, useState } from 'react';
import {
  Table, Input, Button, Tag, Space, message, Modal, Form, Select,
  DatePicker, Timeline, Card, Row, Col, Statistic, Popconfirm, Tooltip
} from 'antd';
import {
  SearchOutlined, ExportOutlined, PlusOutlined, EyeOutlined,
  RollbackOutlined, EditOutlined, ReloadOutlined, DatabaseOutlined
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const statusOptions = [
  { value: 'TRONG_KHO', label: 'Trong kho' },
  { value: 'DA_CAP_PHAT', label: 'Đã cấp phát' }
];

const statusTag = (status) => {
  if (status === 'TRONG_KHO') return <Tag color="success">Trong kho</Tag>;
  if (status === 'DA_CAP_PHAT') return <Tag color="processing">Đã cấp phát</Tag>;
  return <Tag>{status || 'Chưa xác định'}</Tag>;
};

const ThietBiList = () => {
  const [data, setData] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [filterStatus, setFilterStatus] = useState();
  const [filterType, setFilterType] = useState();
  const [filterLocation, setFilterLocation] = useState();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  const [exportOpen, setExportOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [exportForm] = Form.useForm();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [deviceRes, supplierRes] = await Promise.all([
        axiosClient.get('/thiet-bi'),
        axiosClient.get('/nha-cung-cap')
      ]);
      setData(Array.isArray(deviceRes.data) ? deviceRes.data : []);
      setSuppliers(Array.isArray(supplierRes.data) ? supplierRes.data : []);
    } catch (error) {
      message.error('Không tải được dữ liệu thiết bị hoặc nhà cung cấp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const typeOptions = useMemo(() => {
    const values = [...new Set(data.map(x => x.loaiThietBi).filter(Boolean))];
    return values.map(value => ({ value, label: value }));
  }, [data]);

  const locationOptions = useMemo(() => {
    const values = [...new Set(data.map(x => x.viTriKho).filter(Boolean))];
    return values.map(value => ({ value, label: value }));
  }, [data]);

  const filteredData = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return data.filter(item => {
      const matchesKeyword = !q || [
        item.maThietBi, item.tenThietBi, item.serialNumber,
        item.loaiThietBi, item.viTriKho, item.nguoiDangGiu
      ].some(value => String(value || '').toLowerCase().includes(q));

      return matchesKeyword
        && (!filterStatus || item.trangThai === filterStatus)
        && (!filterType || item.loaiThietBi === filterType)
        && (!filterLocation || item.viTriKho === filterLocation);
    });
  }, [data, keyword, filterStatus, filterType, filterLocation]);

  const inStock = data.filter(x => x.trangThai === 'TRONG_KHO').length;
  const assigned = data.filter(x => x.trangThai === 'DA_CAP_PHAT').length;
  const warrantySoon = data.filter(x => {
    if (!x.hanBaoHanh) return false;
    const days = dayjs(x.hanBaoHanh).diff(dayjs(), 'day');
    return days >= 0 && days <= 30;
  }).length;

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue({
      ...record,
      hanBaoHanh: record.hanBaoHanh ? dayjs(record.hanBaoHanh) : null
    });
    setModalOpen(true);
  };

  const handleSave = async (values) => {
    try {
      const payload = {
        ...values,
        hanBaoHanh: values.hanBaoHanh
          ? values.hanBaoHanh.format('YYYY-MM-DD')
          : null,
        trangThai: editing ? editing.trangThai : 'TRONG_KHO',
        nguoiDangGiu: editing ? editing.nguoiDangGiu : null
      };

      if (editing) {
        await axiosClient.put('/thiet-bi/' + editing.id, payload);
        message.success('Cập nhật thiết bị thành công.');
      } else {
        await axiosClient.post('/thiet-bi', payload);
        message.success('Thêm thiết bị thành công.');
      }

      setModalOpen(false);
      form.resetFields();
      await fetchData();
    } catch (error) {
      const status = error.response?.status;
      if (status === 409 || status === 400) {
        message.error('Dữ liệu không hợp lệ hoặc Serial đã tồn tại.');
      } else {
        message.error('Không thể lưu thiết bị. Vui lòng kiểm tra kết nối backend.');
      }
    }
  };

  const handleExport = async (values) => {
    try {
      await axiosClient.put('/thiet-bi/' + selectedRecord.id + '/trang-thai', {
        trangThai: 'DA_CAP_PHAT',
        nguoiDangGiu: values.nguoiNhan + ' (' + values.boPhan + ')',
        mucDich: values.mucDich || ''
      });
      message.success('Đã cập nhật trạng thái cấp phát.');
      setExportOpen(false);
      exportForm.resetFields();
      await fetchData();
    } catch {
      message.error('Xuất kho thất bại.');
    }
  };

  const handleReturn = async (record) => {
    try {
      await axiosClient.put('/thiet-bi/' + record.id + '/trang-thai', {
        trangThai: 'TRONG_KHO',
        nguoiDangGiu: null
      });
      message.success('Đã thu hồi thiết bị về kho.');
      await fetchData();
    } catch {
      message.error('Thu hồi thất bại.');
    }
  };

  const showHistory = async (record) => {
    setSelectedRecord(record);
    try {
      const res = await axiosClient.get('/thiet-bi/' + record.id + '/lich-su');
      setHistoryData(Array.isArray(res.data) ? res.data : []);
      setHistoryOpen(true);
    } catch {
      message.error('Không tải được lịch sử giao dịch.');
    }
  };

  const columns = [
    { title: 'Mã thiết bị', dataIndex: 'maThietBi', key: 'maThietBi', width: 120 },
    { title: 'Tên thiết bị', dataIndex: 'tenThietBi', key: 'tenThietBi', width: 180 },
    { title: 'Serial Number', dataIndex: 'serialNumber', key: 'serialNumber', width: 160 },
    { title: 'Loại thiết bị', dataIndex: 'loaiThietBi', key: 'loaiThietBi', width: 130 },
    { title: 'Vị trí kho', dataIndex: 'viTriKho', key: 'viTriKho', width: 140,
      render: value => value || '—' },
    { title: 'Nhà cung cấp', dataIndex: 'nhaCungCapId', key: 'nhaCungCapId', width: 160,
      render: id => suppliers.find(x => x.id === id)?.tenNcc || '—' },
    { title: 'Hạn bảo hành', dataIndex: 'hanBaoHanh', key: 'hanBaoHanh', width: 120,
      render: value => value ? dayjs(value).format('DD/MM/YYYY') : '—' },
    { title: 'Trạng thái', dataIndex: 'trangThai', key: 'trangThai', width: 120,
      render: statusTag },
    { title: 'Người đang giữ', dataIndex: 'nguoiDangGiu', key: 'nguoiDangGiu', width: 160,
      render: value => value || '—' },
    {
      title: 'Thao tác', key: 'actions', fixed: 'right', width: 190,
      render: (_, record) => (
        <Space size={4}>
          <Tooltip title="Sửa thông tin">
            <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          </Tooltip>
          {record.trangThai === 'TRONG_KHO' ? (
            <Button type="primary" size="small" icon={<ExportOutlined />}
              onClick={() => { setSelectedRecord(record); setExportOpen(true); }}>
              Xuất
            </Button>
          ) : (
            <Popconfirm title="Thu hồi thiết bị này về kho?"
              onConfirm={() => handleReturn(record)} okText="Thu hồi" cancelText="Hủy">
              <Button danger size="small" icon={<RollbackOutlined />}>Thu hồi</Button>
            </Popconfirm>
          )}
          <Tooltip title="Lịch sử">
            <Button size="small" icon={<EyeOutlined />} onClick={() => showHistory(record)} />
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div className="inventory-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Danh sách thiết bị</h2>
          <div style={{ color: '#718096', marginTop: 5 }}>Quản lý thiết bị theo mã và số Serial riêng biệt</div>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>Làm mới</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm thiết bị</Button>
        </Space>
      </div>

      <Row gutter={[12, 12]} style={{ marginBottom: 18 }}>
        <Col xs={12} md={6}><Card><Statistic title="Tổng thiết bị" value={data.length} prefix={<DatabaseOutlined />} /></Card></Col>
        <Col xs={12} md={6}><Card><Statistic title="Trong kho" value={inStock} valueStyle={{ color: '#16834a' }} /></Card></Col>
        <Col xs={12} md={6}><Card><Statistic title="Đã cấp phát" value={assigned} valueStyle={{ color: '#1677ff' }} /></Card></Col>
        <Col xs={12} md={6}><Card><Statistic title="Sắp hết bảo hành" value={warrantySoon} valueStyle={{ color: '#d48806' }} /></Card></Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={[12, 12]}>
          <Col xs={24} md={8}>
            <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm mã, tên, Serial, người giữ..."
              value={keyword} onChange={e => setKeyword(e.target.value)} />
          </Col>
          <Col xs={12} md={5}>
            <Select allowClear style={{ width: '100%' }} placeholder="Trạng thái"
              options={statusOptions} value={filterStatus} onChange={setFilterStatus} />
          </Col>
          <Col xs={12} md={5}>
            <Select allowClear showSearch optionFilterProp="label" style={{ width: '100%' }}
              placeholder="Loại thiết bị" options={typeOptions}
              value={filterType} onChange={setFilterType} />
          </Col>
          <Col xs={12} md={6}>
            <Select allowClear showSearch optionFilterProp="label" style={{ width: '100%' }}
              placeholder="Vị trí kho" options={locationOptions}
              value={filterLocation} onChange={setFilterLocation} />
          </Col>
        </Row>
        <div style={{ color: '#718096', marginTop: 12, fontSize: 13 }}>
          Đang hiển thị {filteredData.length} / {data.length} thiết bị
        </div>
      </Card>

      <Card styles={{ body: { padding: 0 } }}>
        <Table columns={columns} dataSource={filteredData} rowKey="id" loading={loading}
          scroll={{ x: 1500 }} pagination={{ pageSize: 10, showSizeChanger: true,
            showTotal: total => `Tổng ${total} thiết bị` }} />
      </Card>

      <Modal title={editing ? 'Cập nhật thiết bị' : 'Thêm thiết bị mới'}
        open={modalOpen} onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()} okText={editing ? 'Lưu thay đổi' : 'Thêm thiết bị'}
        destroyOnHidden width={650}>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="maThietBi" label="Mã thiết bị" rules={[{ required: true, message: 'Nhập mã thiết bị' }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="serialNumber" label="Serial Number" rules={[{ required: true, message: 'Nhập Serial' }]}>
                <Input disabled={!!editing} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="tenThietBi" label="Tên thiết bị" rules={[{ required: true, message: 'Nhập tên thiết bị' }]}>
            <Input />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="loaiThietBi" label="Loại thiết bị" rules={[{ required: true, message: 'Chọn loại thiết bị' }]}>
                <Select showSearch options={[
                  { value: 'Modem', label: 'Modem' },
                  { value: 'Router', label: 'Router' },
                  { value: 'Switch', label: 'Switch' },
                  { value: 'OLT', label: 'OLT' },
                  { value: 'ONT', label: 'ONT' },
                  { value: 'ONU', label: 'ONU' },
                  { value: 'Khác', label: 'Khác' }
                ]} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="nhaCungCapId" label="Nhà cung cấp">
                <Select allowClear showSearch optionFilterProp="label"
                  options={suppliers.map(x => ({ value: x.id, label: x.tenNcc }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="viTriKho" label="Vị trí kho">
                <Input placeholder="Ví dụ: Kệ A - Tầng 1" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="hanBaoHanh" label="Hạn bảo hành">
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal title={'Cấp phát thiết bị: ' + (selectedRecord?.tenThietBi || '')}
        open={exportOpen} onCancel={() => setExportOpen(false)}
        onOk={() => exportForm.submit()} okText="Xác nhận cấp phát">
        <Form form={exportForm} layout="vertical" onFinish={handleExport}>
          <Form.Item name="nguoiNhan" label="Người nhận"
            rules={[{ required: true, message: 'Nhập tên người nhận' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="boPhan" label="Bộ phận"
            rules={[{ required: true, message: 'Chọn bộ phận' }]}>
            <Select options={[
              { value: 'Trung tâm Viễn thông 1', label: 'Trung tâm Viễn thông 1' },
              { value: 'Trung tâm Viễn thông 2', label: 'Trung tâm Viễn thông 2' },
              { value: 'Phòng Kỹ thuật', label: 'Phòng Kỹ thuật' },
              { value: 'Đội Ứng cứu', label: 'Đội Ứng cứu' }
            ]} />
          </Form.Item>
          <Form.Item name="mucDich" label="Mục đích cấp phát"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title={'Lịch sử giao dịch: ' + (selectedRecord?.tenThietBi || '')}
        open={historyOpen} onCancel={() => setHistoryOpen(false)} footer={null} width={650}>
        <Timeline items={historyData.map(item => ({
          color: item.loaiGiaoDich === 'NHAP_KHO' ? 'green'
            : item.loaiGiaoDich === 'XUAT_KHO' ? 'blue' : 'red',
          children: (
            <div>
              <b>{item.loaiGiaoDich === 'NHAP_KHO' ? 'Nhập kho'
                : item.loaiGiaoDich === 'XUAT_KHO' ? 'Cấp phát'
                : item.loaiGiaoDich === 'THU_HOI' ? 'Thu hồi' : item.loaiGiaoDich}</b>
              <div>{item.ghiChu}</div>
              <small style={{ color: '#8993a4' }}>
                {item.thoiGian ? dayjs(item.thoiGian).format('DD/MM/YYYY HH:mm') : ''}
                {' · '}{item.nguoiThucHien || 'Hệ thống'}
              </small>
            </div>
          )
        }))} />
      </Modal>
    </div>
  );
};

export default ThietBiList;