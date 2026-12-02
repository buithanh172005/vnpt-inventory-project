import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, DatePicker, Form, Input, message, Modal, Select, Space, Table, Tag } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

export default function PhieuXuat() {
  const [data, setData] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [receipts, deviceRes] = await Promise.all([
        axiosClient.get('/phieu-xuat'),
        axiosClient.get('/thiet-bi')
      ]);
      setData(Array.isArray(receipts.data) ? receipts.data : []);
      setDevices(Array.isArray(deviceRes.data) ? deviceRes.data : []);
    } catch {
      message.error('Không tải được phiếu xuất hoặc danh sách thiết bị.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const available = useMemo(
    () => devices.filter(x => x.trangThai === 'TRONG_KHO'),
    [devices]
  );

  const submit = async values => {
    try {
      await axiosClient.post('/phieu-xuat', {
        ...values,
        ngayXuat: values.ngayXuat.format('YYYY-MM-DD'),
        nguoiTao: 'Thủ kho'
      });
      message.success('Lập phiếu xuất và cập nhật thiết bị thành công.');
      setOpen(false);
      form.resetFields();
      await load();
    } catch (error) {
      message.error(error.response?.data?.message || 'Xuất kho thất bại. Vui lòng kiểm tra dữ liệu.');
    }
  };

  const columns = [
    { title: 'Mã phiếu', dataIndex: 'maPhieu', key: 'maPhieu' },
    { title: 'Ngày xuất', dataIndex: 'ngayXuat', key: 'ngayXuat',
      render: v => v ? dayjs(v).format('DD/MM/YYYY') : '—' },
    { title: 'Người nhận', dataIndex: 'nguoiNhan', key: 'nguoiNhan' },
    { title: 'Bộ phận', dataIndex: 'boPhan', key: 'boPhan' },
    { title: 'Mục đích', dataIndex: 'mucDich', key: 'mucDich',
      render: v => v || '—' }
  ];

  return <div>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18,flexWrap:'wrap',gap:12}}>
      <div>
        <h2 style={{margin:0}}>Phiếu xuất kho</h2>
        <div style={{color:'#718096',marginTop:5}}>Lập phiếu xuất nhiều thiết bị theo Serial</div>
      </div>
      <Space>
        <Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => {form.resetFields();setOpen(true);}}>Lập phiếu xuất</Button>
      </Space>
    </div>
    <Card styles={{body:{padding:0}}}>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        pagination={{pageSize:10,showTotal:t=>`Tổng ${t} phiếu`}} />
    </Card>
    <Modal title="Lập phiếu xuất kho" open={open} width={700}
      onCancel={()=>setOpen(false)} onOk={()=>form.submit()} okText="Xác nhận xuất kho" destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit}>
        <Form.Item name="maPhieu" label="Mã phiếu xuất"
          rules={[{required:true,message:'Nhập mã phiếu'}]}>
          <Input placeholder="VD: PX-2026-001" />
        </Form.Item>
        <Form.Item name="ngayXuat" label="Ngày xuất"
          rules={[{required:true,message:'Chọn ngày xuất'}]}>
          <DatePicker style={{width:'100%'}} format="DD/MM/YYYY" />
        </Form.Item>
        <Form.Item name="nguoiNhan" label="Người nhận"
          rules={[{required:true,message:'Nhập người nhận'}]}>
          <Input />
        </Form.Item>
        <Form.Item name="boPhan" label="Bộ phận"
          rules={[{required:true,message:'Nhập bộ phận'}]}>
          <Input />
        </Form.Item>
        <Form.Item name="mucDich" label="Mục đích"><Input /></Form.Item>
        <Form.Item name="danhSachThietBiId" label={`Thiết bị trong kho (${available.length})`}
          rules={[{required:true,message:'Chọn ít nhất một thiết bị'}]}>
          <Select mode="multiple" showSearch optionFilterProp="label"
            placeholder="Chọn thiết bị theo tên hoặc Serial"
            options={available.map(x=>({
              value:x.id,
              label:`${x.tenThietBi} | ${x.serialNumber} | ${x.maThietBi}`
            }))} />
        </Form.Item>
        <Form.Item name="ghiChu" label="Ghi chú"><Input.TextArea rows={2}/></Form.Item>
      </Form>
      <div style={{color:'#718096',fontSize:12}}>
        Hệ thống chỉ cho phép chọn thiết bị đang ở trạng thái Trong kho.
      </div>
    </Modal>
  </div>;
}