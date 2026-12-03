import React, { useEffect, useMemo, useState } from 'react';
import {
  Button, Card, DatePicker, Form, Input, message, Modal,
  Select, Space, Table, Row, Col, Tag, Empty
} from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import axiosClient from '../api/axiosClient';

export default function PhieuThuHoi() {
  const [rows, setRows] = useState([]);
  const [devices, setDevices] = useState([]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([
        axiosClient.get('/phieu-thu-hoi'),
        axiosClient.get('/thiet-bi'),
      ]);
      setRows(Array.isArray(a.data) ? a.data : []);
      setDevices(Array.isArray(b.data) ? b.data : []);
    } catch {
      message.error('Không tải được dữ liệu thu hồi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const available = useMemo(
    () => devices.filter((x) => x.trangThai === 'DA_CAP_PHAT'),
    [devices]
  );

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.maPhieu, r.nguoiTra, r.nguoiTiepNhan, r.ghiChu]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [rows, keyword]);

  const submit = async (v) => {
    try {
      await axiosClient.post('/phieu-thu-hoi', {
        ...v,
        ngayThuHoi: v.ngayThuHoi.format('YYYY-MM-DD'),
        nguoiTiepNhan:
          JSON.parse(localStorage.getItem('vnpt_user') || '{}').tenDangNhap || 'Thủ kho',
      });
      message.success('Đã lập phiếu thu hồi');
      setOpen(false);
      form.resetFields();
      load();
    } catch (e) {
      message.error(e.response?.data?.message || 'Thu hồi thất bại');
    }
  };

  const cols = [
    {
      title: 'Mã phiếu',
      dataIndex: 'maPhieu',
      render: (v) => <Tag color="orange">{v}</Tag>,
    },
    {
      title: 'Ngày thu hồi',
      dataIndex: 'ngayThuHoi',
      render: (v) => (v ? dayjs(v).format('DD/MM/YYYY') : '—'),
    },
    { title: 'Người trả', dataIndex: 'nguoiTra' },
    { title: 'Người tiếp nhận', dataIndex: 'nguoiTiepNhan' },
    { title: 'Ghi chú', dataIndex: 'ghiChu', render: (v) => v || '—' },
  ];

  return (
    <div>
      <Card className="vnpt-surface-card vnpt-toolbar-card">
        <Row gutter={[12, 12]} align="middle" justify="space-between">
          <Col xs={24} md={12}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã phiếu, người trả, người tiếp nhận..."
              style={{ maxWidth: 320 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </Col>
          <Col xs={24} md={12} style={{ textAlign: 'right' }}>
            <Space wrap>
              <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
                Làm mới
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  form.resetFields();
                  setOpen(true);
                }}
              >
                Lập phiếu thu hồi
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card className="vnpt-surface-card">
        <Table
          className="vnpt-table"
          rowKey="id"
          columns={cols}
          dataSource={filteredRows}
          loading={loading}
          scroll={{ x: 680 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Chưa có phiếu thu hồi nào"
              />
            ),
          }}
        />
      </Card>

      <Modal
        title="Lập phiếu thu hồi thiết bị"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        okText="Xác nhận thu hồi"
        cancelText="Hủy"
        width={680}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="maPhieu" label="Mã phiếu" rules={[{ required: true, message: 'Nhập mã phiếu' }]}>
                <Input placeholder="TH-2026-001" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="ngayThuHoi" label="Ngày thu hồi" rules={[{ required: true, message: 'Chọn ngày thu hồi' }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="nguoiTra" label="Người trả" rules={[{ required: true, message: 'Nhập tên người trả' }]}>
            <Input placeholder="Họ tên cán bộ bàn giao lại" />
          </Form.Item>
          <Form.Item
            name="danhSachThietBiId"
            label={`Thiết bị đã cấp phát (${available.length})`}
            rules={[{ required: true, message: 'Chọn thiết bị thu hồi' }]}
          >
            <Select
              mode="multiple"
              showSearch
              optionFilterProp="label"
              placeholder="Chọn thiết bị thu hồi về kho"
              options={available.map((x) => ({
                value: x.id,
                label: `${x.tenThietBi} | SN: ${x.serialNumber}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="ghiChu" label="Ghi chú tình trạng">
            <Input.TextArea rows={2} placeholder="Tình trạng thiết bị khi thu hồi..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
