import React, { useEffect, useMemo, useState } from 'react';
import {
  Button, Card, DatePicker, Descriptions, Form, Input, message,
  Modal, Select, Space, Table, Row, Col, Tag, Empty
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, EyeOutlined, SearchOutlined
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

export default function PhieuXuat() {
  const [rows, setRows] = useState([]);
  const [devices, setDevices] = useState([]);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([
        axiosClient.get('/phieu-xuat'),
        axiosClient.get('/thiet-bi'),
      ]);
      setRows(Array.isArray(a.data) ? a.data : []);
      setDevices(Array.isArray(b.data) ? b.data : []);
    } catch {
      message.error('Không tải được phiếu xuất hoặc thiết bị');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const available = useMemo(
    () => devices.filter((x) => x.trangThai === 'TRONG_KHO'),
    [devices]
  );

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.maPhieu, r.nguoiNhan, r.boPhan, r.mucDich]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [rows, keyword]);

  const submit = async (v) => {
    try {
      await axiosClient.post('/phieu-xuat', {
        ...v,
        ngayXuat: v.ngayXuat.format('YYYY-MM-DD'),
        nguoiTao:
          JSON.parse(localStorage.getItem('vnpt_user') || '{}').tenDangNhap || 'Thủ kho',
      });
      message.success('Lập phiếu xuất thành công');
      setOpen(false);
      form.resetFields();
      load();
    } catch (e) {
      message.error(e.response?.data?.message || 'Xuất kho thất bại');
    }
  };

  const show = async (r) => {
    try {
      const x = await axiosClient.get(`/phieu-xuat/${r.id}`);
      setDetail(x.data);
    } catch {
      message.error('Không tải được chi tiết phiếu');
    }
  };

  const columns = [
    {
      title: 'Mã phiếu',
      dataIndex: 'maPhieu',
      render: (v) => <Tag color="blue">{v}</Tag>,
    },
    {
      title: 'Ngày xuất',
      dataIndex: 'ngayXuat',
      render: (v) => (v ? dayjs(v).format('DD/MM/YYYY') : '—'),
    },
    { title: 'Người nhận', dataIndex: 'nguoiNhan' },
    { title: 'Bộ phận', dataIndex: 'boPhan', render: (v) => v || '—' },
    { title: 'Mục đích', dataIndex: 'mucDich', render: (v) => v || '—' },
    {
      title: 'Chi tiết',
      width: 110,
      render: (_, r) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => show(r)}>
          Xem
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Card className="vnpt-surface-card vnpt-toolbar-card">
        <Row gutter={[12, 12]} align="middle" justify="space-between">
          <Col xs={24} md={12}>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Tìm mã phiếu, người nhận, bộ phận..."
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
                Lập phiếu xuất
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card className="vnpt-surface-card">
        <Table
          className="vnpt-table"
          rowKey="id"
          columns={columns}
          dataSource={filteredRows}
          loading={loading}
          scroll={{ x: 720 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Chưa có phiếu xuất kho nào"
              />
            ),
          }}
        />
      </Card>

      <Modal
        title="Lập phiếu xuất kho"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        okText="Xác nhận xuất kho"
        cancelText="Hủy"
        width={720}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={submit}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="maPhieu" label="Mã phiếu" rules={[{ required: true, message: 'Nhập mã phiếu' }]}>
                <Input placeholder="PX-2026-001" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="ngayXuat" label="Ngày xuất" rules={[{ required: true, message: 'Chọn ngày xuất' }]}>
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="nguoiNhan" label="Người nhận" rules={[{ required: true, message: 'Nhập người nhận' }]}>
                <Input placeholder="Họ tên cán bộ nhận" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="boPhan" label="Bộ phận / Đơn vị">
                <Input placeholder="Phòng Kỹ thuật / Trung tâm VT..." />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="danhSachThietBiId"
            label={`Thiết bị trong kho sẵn sàng xuất (${available.length})`}
            rules={[{ required: true, message: 'Chọn ít nhất một thiết bị' }]}
          >
            <Select
              mode="multiple"
              showSearch
              optionFilterProp="label"
              placeholder="Chọn thiết bị xuất kho"
              options={available.map((x) => ({
                value: x.id,
                label: `${x.tenThietBi} | SN: ${x.serialNumber}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="mucDich" label="Mục đích xuất kho">
            <Input.TextArea rows={2} placeholder="Triển khai tuyến cáp, thay thế thiết bị..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Chi tiết phiếu xuất kho"
        open={!!detail}
        onCancel={() => setDetail(null)}
        footer={null}
        width={820}
      >
        {detail && (
          <>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Mã phiếu">{detail.phieu?.maPhieu}</Descriptions.Item>
              <Descriptions.Item label="Ngày xuất">{detail.phieu?.ngayXuat}</Descriptions.Item>
              <Descriptions.Item label="Người nhận">{detail.phieu?.nguoiNhan || '—'}</Descriptions.Item>
              <Descriptions.Item label="Bộ phận">{detail.phieu?.boPhan || '—'}</Descriptions.Item>
              <Descriptions.Item label="Mục đích" span={2}>{detail.phieu?.mucDich || '—'}</Descriptions.Item>
            </Descriptions>
            <Table
              style={{ marginTop: 16 }}
              rowKey="id"
              pagination={false}
              dataSource={detail.thietBi || []}
              columns={[
                { title: 'Mã thiết bị', dataIndex: 'maThietBi' },
                { title: 'Tên thiết bị', dataIndex: 'tenThietBi' },
                { title: 'Serial Number', dataIndex: 'serialNumber' },
                { title: 'Loại', dataIndex: 'loaiThietBi' },
              ]}
            />
          </>
        )}
      </Modal>
    </div>
  );
}
