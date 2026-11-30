import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, message, Space } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';

const NhaCungCap = () => {
  const [data, setData] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    const res = await axiosClient.get('/nha-cung-cap');
    setData(res.data);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = async (values) => {
    await axiosClient.post('/nha-cung-cap', values);
    message.success('Thêm nhà cung cấp thành công!');
    setIsModalOpen(false);
    form.resetFields();
    fetchData();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Bạn có chắc muốn xóa nhà cung cấp này?')) {
      await axiosClient.delete('/nha-cung-cap/' + id);
      message.success('Đã xóa!');
      fetchData();
    }
  };

  const columns = [
    { title: 'Tên Nhà Cung Cấp', dataIndex: 'tenNcc', key: 'tenNcc' },
    { title: 'Số điện thoại', dataIndex: 'soDienThoai', key: 'soDienThoai' },
    { title: 'Địa chỉ', dataIndex: 'diaChi', key: 'diaChi' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    { title: 'Thao tác', key: 'action', render: (_, record) => (
        <Button type="primary" danger size="small" icon={<DeleteOutlined />} onClick={() => handleDelete(record.id)}>Xóa</Button>
      ) },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Quản lý Nhà cung cấp</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>Thêm Nhà cung cấp</Button>
      </div>
      <Table columns={columns} dataSource={data} rowKey="id" pagination={{ pageSize: 10 }} />

      <Modal title="Thêm Nhà cung cấp" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleAdd}>
          <Form.Item name="tenNcc" label="Tên nhà cung cấp" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="soDienThoai" label="Số điện thoại"><Input /></Form.Item>
          <Form.Item name="diaChi" label="Địa chỉ"><Input /></Form.Item>
          <Form.Item name="email" label="Email"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
export default NhaCungCap;