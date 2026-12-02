import React, { useEffect, useState } from 'react';
import { Table, Input, Button, Tag, Space, message, Modal, Form, Select, DatePicker, Timeline } from 'antd';
import { SearchOutlined, ExportOutlined, PlusOutlined, EyeOutlined, RollbackOutlined } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const ThietBiList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const [isXuatKhoOpen, setIsXuatKhoOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [xuatKhoForm] = Form.useForm();

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState([]);

  const fetchData = async (searchKeyword = '') => {
    setLoading(true);
    try {
      const url = searchKeyword ? '/thiet-bi/search?keyword=' + searchKeyword : '/thiet-bi';
      const res = await axiosClient.get(url);
      setData(res.data);
    } catch (error) { message.error('Lỗi tải dữ liệu!'); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleThemMoi = async (values) => {
    try {
      const payload = { ...values, hanBaoHanh: values.hanBaoHanh ? values.hanBaoHanh.format('YYYY-MM-DD') : null, trangThai: 'TRONG_KHO' };
      await axiosClient.post('/thiet-bi', payload);
      message.success('Thêm thiết bị thành công!'); setIsModalOpen(false); form.resetFields(); fetchData();
    } catch (error) { message.error('Lỗi khi thêm thiết bị!'); }
  };

  const handleXuatKhoSubmit = async (values) => {
    try {
      // Truyền thêm mucDich xuống Backend
      await axiosClient.put('/thiet-bi/' + selectedRecord.id + '/trang-thai', { 
        trangThai: 'DA_CAP_PHAT', 
        nguoiDangGiu: values.nguoiNhan + ' (' + values.boPhan + ')',
        mucDich: values.mucDich || ''
      });
      message.success('Xuất kho thành công!'); setIsXuatKhoOpen(false); fetchData();
    } catch (error) { message.error('Lỗi xuất kho!'); }
  };

  const handleThuHoi = async (record) => {
    if(window.confirm('Bạn có chắc muốn thu hồi thiết bị ' + record.tenThietBi + ' về kho?')) {
      await axiosClient.put('/thiet-bi/' + record.id + '/trang-thai', { trangThai: 'TRONG_KHO', nguoiDangGiu: null });
      message.success('Đã thu hồi về kho!'); fetchData();
    }
  };

  const showHistory = async (record) => {
    setSelectedRecord(record);
    try {
      const res = await axiosClient.get('/thiet-bi/' + record.id + '/lich-su');
      setHistoryData(res.data);
      setIsHistoryOpen(true);
    } catch (error) { message.error('Không tải được lịch sử'); }
  };

  const columns = [
    { title: 'Mã TB', dataIndex: 'maThietBi', key: 'maThietBi' },
    { title: 'Tên thiết bị', dataIndex: 'tenThietBi', key: 'tenThietBi' },
    { title: 'Serial', dataIndex: 'serialNumber', key: 'serialNumber' },
    { title: 'Trạng thái', dataIndex: 'trangThai', key: 'trangThai', render: (text) => text === 'TRONG_KHO' ? <Tag color="green">Trong kho</Tag> : text === 'DA_CAP_PHAT' ? <Tag color="blue">Đã cấp phát</Tag> : <Tag color="red">{text}</Tag> },
    { title: 'Người giữ', dataIndex: 'nguoiDangGiu', key: 'nguoiDangGiu' },
    { title: 'Thao tác', key: 'action', render: (_, record) => (
        <Space>
          {record.trangThai === 'TRONG_KHO' && <Button type="primary" size="small" icon={<ExportOutlined />} onClick={() => { setSelectedRecord(record); setIsXuatKhoOpen(true); }}>Xuất kho</Button>}
          {record.trangThai === 'DA_CAP_PHAT' && <Button danger size="small" icon={<RollbackOutlined />} onClick={() => handleThuHoi(record)}>Thu hồi</Button>}
          <Button type="dashed" size="small" icon={<EyeOutlined />} onClick={() => showHistory(record)}>Lịch sử</Button>
        </Space>
      ) },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>Danh sách thiết bị</h2>
        <Space>
          <Input placeholder="Tìm kiếm..." prefix={<SearchOutlined />} style={{ width: 250 }} value={keyword} onChange={(e) => setKeyword(e.target.value)} onPressEnter={() => fetchData(keyword)} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>Thêm thiết bị</Button>
        </Space>
      </div>
      <Table columns={columns} dataSource={data} rowKey="id" loading={loading} pagination={{ pageSize: 10 }} />

      <Modal title="Thêm thiết bị mới" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleThemMoi}>
          <Form.Item name="maThietBi" label="Mã thiết bị" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="serialNumber" label="Serial" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="tenThietBi" label="Tên thiết bị" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="loaiThietBi" label="Loại" rules={[{ required: true }]}><Select options={[{ value: 'Modem' }, { value: 'Router' }, { value: 'Switch' }, { value: 'OLT' }]} /></Form.Item>
          <Form.Item name="viTriKho" label="Vị trí kho"><Input placeholder="VD: Kệ A - Tầng 1" /></Form.Item>
          <Form.Item name="hanBaoHanh" label="Hạn bảo hành"><DatePicker style={{ width: '100%' }} /></Form.Item>
        </Form>
      </Modal>

      <Modal title={'Phiếu Xuất Kho: ' + (selectedRecord?.tenThietBi || '')} open={isXuatKhoOpen} onCancel={() => setIsXuatKhoOpen(false)} onOk={() => xuatKhoForm.submit()} okText="Xác nhận Xuất">
        <Form form={xuatKhoForm} layout="vertical" onFinish={handleXuatKhoSubmit}>
          <Form.Item name="nguoiNhan" label="Tên kỹ thuật viên nhận" rules={[{ required: true, message: 'Vui lòng nhập tên!' }]}><Input /></Form.Item>
          <Form.Item name="boPhan" label="Bộ phận / Phòng ban" rules={[{ required: true }]}>
            <Select options={[{ value: 'Trung tâm Viễn thông 1' }, { value: 'Trung tâm Viễn thông 2' }, { value: 'Phòng Kỹ thuật' }, { value: 'Đội Ứng cứu' }]} />
          </Form.Item>
          <Form.Item name="mucDich" label="Mục đích"><Input placeholder="VD: Lắp mới cho khách hàng" /></Form.Item>
        </Form>
      </Modal>

      <Modal title={'Lịch sử giao dịch: ' + (selectedRecord?.tenThietBi || '')} open={isHistoryOpen} onCancel={() => setIsHistoryOpen(false)} footer={null} width={600}>
        <Timeline style={{ marginTop: 20 }} items={historyData.map(item => ({
          color: item.loaiGiaoDich === 'NHAP_KHO' ? 'green' : item.loaiGiaoDich === 'XUAT_KHO' ? 'blue' : 'red',
          children: (
            <div>
              <p style={{ fontWeight: 'bold' }}>{item.loaiGiaoDich === 'NHAP_KHO' ? 'Nhập kho' : item.loaiGiaoDich === 'XUAT_KHO' ? 'Xuất kho' : 'Thu hồi'}</p>
              <p>{item.ghiChu}</p>
              <p style={{ fontSize: '12px', color: '#888' }}>{dayjs(item.thoiGian).format('DD/MM/YYYY HH:mm')} - Người thực hiện: {item.nguoiThucHien}</p>
            </div>
          )
        }))} />
      </Modal>
    </div>
  );
};
export default ThietBiList;