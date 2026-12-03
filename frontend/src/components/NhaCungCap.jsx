import React, { useEffect, useState } from 'react';
import {
  Table, Button, Modal, Form, Input, message, Space, Card, Popconfirm,
  Row, Col, Statistic, Tag
} from 'antd';
import {
  PlusOutlined, DeleteOutlined, EditOutlined, ReloadOutlined,
  ShopOutlined
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';

const NhaCungCap = () => {
  const [data, setData] = useState([]);
  const isAdmin = JSON.parse(localStorage.getItem('vnpt_user') || '{}').vaiTro === 'ADMIN';
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/nha-cung-cap');
      setData(Array.isArray(res.data) ? res.data : []);
    } catch {
      message.error('Không tải được danh sách nhà cung cấp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    form.setFieldsValue(record);
    setOpen(true);
  };

  const handleSave = async (values) => {
    try {
      if (editing) {
        await axiosClient.put('/nha-cung-cap/' + editing.id, values);
        message.success('Cập nhật nhà cung cấp thành công.');
      } else {
        await axiosClient.post('/nha-cung-cap', values);
        message.success('Thêm nhà cung cấp thành công.');
      }
      setOpen(false);
      form.resetFields();
      await fetchData();
    } catch {
      message.error('Không thể lưu nhà cung cấp. Vui lòng kiểm tra dữ liệu.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axiosClient.delete('/nha-cung-cap/' + id);
      message.success('Đã xóa nhà cung cấp.');
      await fetchData();
    } catch {
      message.error('Không thể xóa. Có thể nhà cung cấp đang được thiết bị hoặc phiếu nhập sử dụng.');
    }
  };

  const columns = [
    { title: 'Tên nhà cung cấp', dataIndex: 'tenNcc', key: 'tenNcc',
      render: value => <b>{value}</b> },
    { title: 'Số điện thoại', dataIndex: 'soDienThoai', key: 'soDienThoai',
      render: value => value || '—' },
    { title: 'Email', dataIndex: 'email', key: 'email',
      render: value => value || '—' },
    { title: 'Địa chỉ', dataIndex: 'diaChi', key: 'diaChi',
      render: value => value || '—' },
    {
      title: 'Thao tác', key: 'action', width: 150,
      render: (_, record) => isAdmin ? (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => openEdit(record)}>Sửa</Button>
          <Popconfirm title="Bạn chắc chắn muốn xóa nhà cung cấp này?"
            description="Nếu đang được dữ liệu khác sử dụng, backend có thể từ chối thao tác."
            onConfirm={() => handleDelete(record.id)} okText="Xóa" cancelText="Hủy">
            <Button danger icon={<DeleteOutlined />} size="small" />
          </Popconfirm>
        </Space>
      ) : '—'
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Quản lý nhà cung cấp</h2>
          <div style={{ color: '#718096', marginTop: 5 }}>Thông tin các đơn vị cung ứng thiết bị</div>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>Làm mới</Button>
          {isAdmin && <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Thêm nhà cung cấp</Button>}
        </Space>
      </div>

      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={8}>
          <Card><Statistic title="Tổng nhà cung cấp" value={data.length} prefix={<ShopOutlined />} /></Card>
        </Col>
        <Col xs={24} md={16}>
          <Card>
            <Tag color="blue">Lưu ý</Tag>
            Thông tin nhà cung cấp được dùng khi khai báo thiết bị và lập phiếu nhập kho.
          </Card>
        </Col>
      </Row>

      <Card styles={{ body: { padding: 0 } }}>
        <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
          pagination={{ pageSize: 10, showTotal: total => `Tổng ${total} nhà cung cấp` }} />
      </Card>

      {isAdmin && <Modal title={editing ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp'}
        open={open} onCancel={() => setOpen(false)}
        onOk={() => form.submit()} okText={editing ? 'Lưu thay đổi' : 'Thêm mới'}
        destroyOnHidden>
        <Form form={form} layout="vertical" onFinish={handleSave}>
          <Form.Item name="tenNcc" label="Tên nhà cung cấp"
            rules={[{ required: true, message: 'Vui lòng nhập tên nhà cung cấp' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="soDienThoai" label="Số điện thoại">
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email"
            rules={[{ type: 'email', message: 'Email không đúng định dạng' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="diaChi" label="Địa chỉ">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>}
    </div>
  );
};

export default NhaCungCap;