import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, DatePicker, message, Space, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const PhieuNhap = () => {
  const [data, setData] = useState([]);
  const [nccList, setNccList] = useState([]);
  const [thietBiList, setThietBiList] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    const res = await axiosClient.get('/phieu-nhap');
    setData(res.data);
    const nccRes = await axiosClient.get('/nha-cung-cap');
    setNccList(nccRes.data);
    const tbRes = await axiosClient.get('/thiet-bi');
    setThietBiList(tbRes.data);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAdd = async (values) => {
    const payload = {
      ...values,
      ngayNhap: values.ngayNhap.format('YYYY-MM-DD'),
      nguoiTao: 'Thủ kho',
      danhSachThietBiId: values.danhSachThietBiId || []
    };
    await axiosClient.post('/phieu-nhap', payload);
    message.success('Tạo phiếu nhập thành công!');
    setIsModalOpen(false);
    form.resetFields();
    fetchData();
  };

  const columns = [
    { title: 'Mã Phiếu', dataIndex: 'maPhieu', key: 'maPhieu' },
    { title: 'Ngày Nhập', dataIndex: 'ngayNhap', key: 'ngayNhap' },
    { title: 'Người tạo', dataIndex: 'nguoiTao', key: 'nguoiTao' },
    { title: 'Ghi chú', dataIndex: 'ghiChu', key: 'ghiChu' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Quản lý Phiếu Nhập Kho</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>Lập Phiếu Nhập</Button>
      </div>
      <Table columns={columns} dataSource={data} rowKey="id" pagination={{ pageSize: 10 }} />

      <Modal title="Lập Phiếu Nhập Kho" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} width={700}>
        <Form form={form} layout="vertical" onFinish={handleAdd}>
          <Form.Item name="maPhieu" label="Mã Phiếu" rules={[{ required: true }]}><Input placeholder="VD: PN-2023-001" /></Form.Item>
          <Form.Item name="ngayNhap" label="Ngày Nhập" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="nhaCungCapId" label="Nhà cung cấp" rules={[{ required: true }]}>
            <Select options={nccList.map(n => ({ value: n.id, label: n.tenNcc }))} />
          </Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú"><Input /></Form.Item>
          <Form.Item name="danhSachThietBiId" label="Chọn thiết bị đưa vào phiếu">
            <Select mode="multiple" placeholder="Chọn các thiết bị" options={thietBiList.map(t => ({ value: t.id, label: t.tenThietBi + ' - ' + t.serialNumber }))} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
export default PhieuNhap;