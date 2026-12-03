import React, { useEffect, useMemo, useState } from 'react';
import {
  Table, Button, Modal, Form, Input, Select, DatePicker,
  message, Space, Card, Descriptions, Row, Col, Divider,
  Popconfirm, Empty, Tag
} from 'antd';
import {
  PlusOutlined, EyeOutlined, DeleteOutlined, ReloadOutlined, SearchOutlined
} from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

export default function PhieuNhap() {
  const [rows, setRows] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [devices, setDevices] = useState([]);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [supplierFilter, setSupplierFilter] = useState(null);

  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [a, b, c] = await Promise.all([
        axiosClient.get('/phieu-nhap'),
        axiosClient.get('/nha-cung-cap'),
        axiosClient.get('/thiet-bi')
      ]);
      setRows(Array.isArray(a.data) ? a.data : []);
      setSuppliers(Array.isArray(b.data) ? b.data : []);
      setDevices(Array.isArray(c.data) ? c.data : []);
    } catch {
      message.error('Không tải được dữ liệu phiếu nhập');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s.tenNcc])),
    [suppliers]
  );

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return rows.filter((r) => {
      const nccName = (supplierMap.get(r.nhaCungCapId) || '').toLowerCase();
      const matchKeyword =
        !q ||
        String(r.maPhieu || '').toLowerCase().includes(q) ||
        String(r.nguoiTao || '').toLowerCase().includes(q) ||
        String(r.ghiChu || '').toLowerCase().includes(q) ||
        nccName.includes(q);
      const matchSupplier = !supplierFilter || r.nhaCungCapId === supplierFilter;
      return matchKeyword && matchSupplier;
    });
  }, [rows, keyword, supplierFilter, supplierMap]);

  const submit = async (values) => {
    const newItems = (values.danhSachThietBiMoi || []).map((item) => ({
      maThietBi: item.maThietBi?.trim(),
      serialNumber: item.serialNumber?.trim(),
      tenThietBi: item.tenThietBi?.trim(),
      loaiThietBi: item.loaiThietBi,
      viTriKho: item.viTriKho?.trim() || null,
      hanBaoHanh: item.hanBaoHanh ? item.hanBaoHanh.format('YYYY-MM-DD') : null
    }));

    const payload = {
      maPhieu: values.maPhieu.trim(),
      ngayNhap: values.ngayNhap.format('YYYY-MM-DD'),
      nhaCungCapId: values.nhaCungCapId,
      nguoiTao:
        JSON.parse(localStorage.getItem('vnpt_user') || '{}').tenDangNhap || 'Thủ kho',
      ghiChu: values.ghiChu || '',
      danhSachThietBiId: values.danhSachThietBiId || [],
      danhSachThietBiMoi: newItems
    };

    try {
      await axiosClient.post('/phieu-nhap', payload);
      message.success('Nhập kho thành công');
      setOpen(false);
      form.resetFields();
      await load();
    } catch (e) {
      message.error(e.response?.data?.message || 'Không thể lập phiếu nhập');
    }
  };

  const show = async (row) => {
    try {
      const result = await axiosClient.get(`/phieu-nhap/${row.id}`);
      setDetail(result.data);
    } catch {
      message.error('Không tải được chi tiết phiếu');
    }
  };

  const inStock = devices.filter((item) => item.trangThai === 'TRONG_KHO');

  const columns = [
    {
      title: 'Mã phiếu',
      dataIndex: 'maPhieu',
      key: 'maPhieu',
      render: (v) => <Tag color="blue">{v}</Tag>
    },
    {
      title: 'Ngày nhập',
      dataIndex: 'ngayNhap',
      key: 'ngayNhap',
      render: (value) => (value ? dayjs(value).format('DD/MM/YYYY') : '—')
    },
    {
      title: 'Nhà cung cấp',
      dataIndex: 'nhaCungCapId',
      key: 'nhaCungCapId',
      render: (id) => supplierMap.get(id) || '—'
    },
    {
      title: 'Người tạo',
      dataIndex: 'nguoiTao',
      key: 'nguoiTao'
    },
    {
      title: 'Ghi chú',
      dataIndex: 'ghiChu',
      key: 'ghiChu',
      render: (v) => v || '—'
    },
    {
      title: 'Chi tiết',
      key: 'actions',
      width: 110,
      render: (_, row) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => show(row)}>
          Xem
        </Button>
      )
    }
  ];

  return (
    <div>
      <Card className="vnpt-surface-card vnpt-toolbar-card">
        <Row gutter={[12, 12]} align="middle" justify="space-between">
          <Col xs={24} md={14}>
            <Space wrap>
              <Input
                allowClear
                prefix={<SearchOutlined />}
                placeholder="Tìm mã phiếu, nhà cung cấp, người tạo..."
                style={{ width: 280 }}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
              <Select
                allowClear
                placeholder="Lọc nhà cung cấp"
                style={{ width: 210 }}
                value={supplierFilter}
                onChange={setSupplierFilter}
                options={suppliers.map((x) => ({ value: x.id, label: x.tenNcc }))}
              />
            </Space>
          </Col>
          <Col xs={24} md={10} style={{ textAlign: 'right' }}>
            <Space wrap>
              <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
                Làm mới
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  form.resetFields();
                  form.setFieldsValue({ danhSachThietBiMoi: [{}] });
                  setOpen(true);
                }}
              >
                Lập phiếu nhập mới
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
          scroll={{ x: 760 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Chưa có phiếu nhập kho nào"
              />
            )
          }}
        />
      </Card>

      <Modal
        title="Lập phiếu nhập kho"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        okText="Xác nhận nhập kho"
        cancelText="Hủy"
        width={950}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={submit}
          initialValues={{ danhSachThietBiMoi: [{}] }}
        >
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item
                name="maPhieu"
                label="Mã phiếu nhập"
                rules={[{ required: true, whitespace: true, message: 'Nhập mã phiếu' }]}
              >
                <Input placeholder="PN-2026-001" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="ngayNhap"
                label="Ngày nhập"
                rules={[{ required: true, message: 'Chọn ngày nhập' }]}
              >
                <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item
                name="nhaCungCapId"
                label="Nhà cung cấp"
                rules={[{ required: true, message: 'Chọn nhà cung cấp' }]}
              >
                <Select
                  showSearch
                  optionFilterProp="label"
                  options={suppliers.map((x) => ({ value: x.id, label: x.tenNcc }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">Thiết bị mới nhập kho</Divider>

          <Form.List
            name="danhSachThietBiMoi"
            rules={[
              {
                validator: async (_, value) => {
                  if (!value || value.length < 1) {
                    throw new Error('Cần ít nhất một thiết bị mới');
                  }
                }
              }
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <>
                {fields.map((field, index) => (
                  <Card
                    key={field.key}
                    size="small"
                    title={`Thiết bị ${index + 1}`}
                    style={{ marginBottom: 12 }}
                    extra={
                      fields.length > 1 && (
                        <Popconfirm
                          title="Xóa thiết bị này?"
                          onConfirm={() => remove(field.name)}
                        >
                          <Button danger type="text" icon={<DeleteOutlined />} />
                        </Popconfirm>
                      )
                    }
                  >
                    <Row gutter={12}>
                      <Col xs={24} md={8}>
                        <Form.Item
                          name={[field.name, 'maThietBi']}
                          label="Mã thiết bị"
                          rules={[{ required: true, whitespace: true, message: 'Nhập mã thiết bị' }]}
                        >
                          <Input placeholder="TB-001" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          name={[field.name, 'serialNumber']}
                          label="Serial Number"
                          rules={[{ required: true, whitespace: true, message: 'Nhập Serial Number' }]}
                        >
                          <Input placeholder="Serial duy nhất" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          name={[field.name, 'tenThietBi']}
                          label="Tên thiết bị"
                          rules={[{ required: true, whitespace: true, message: 'Nhập tên thiết bị' }]}
                        >
                          <Input placeholder="Modem Wi-Fi..." />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item
                          name={[field.name, 'loaiThietBi']}
                          label="Loại thiết bị"
                          rules={[{ required: true, message: 'Chọn loại thiết bị' }]}
                        >
                          <Select
                            showSearch
                            options={[
                              { value: 'Modem', label: 'Modem' },
                              { value: 'Router', label: 'Router' },
                              { value: 'Switch', label: 'Switch' },
                              { value: 'OLT', label: 'OLT' },
                              { value: 'ONT', label: 'ONT' },
                              { value: 'ONU', label: 'ONU' },
                              { value: 'Khác', label: 'Khác' }
                            ]}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item name={[field.name, 'viTriKho']} label="Vị trí kho">
                          <Input placeholder="Kệ A - Tầng 1" />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={8}>
                        <Form.Item name={[field.name, 'hanBaoHanh']} label="Hạn bảo hành">
                          <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                        </Form.Item>
                      </Col>
                    </Row>
                  </Card>
                ))}

                <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add({})}>
                  Thêm thiết bị vào phiếu
                </Button>
                <Form.ErrorList errors={errors} />
              </>
            )}
          </Form.List>

          <Divider orientation="left">Thiết bị đã có trong kho (nếu cần)</Divider>

          <Form.Item name="danhSachThietBiId" label="Chọn thiết bị hiện có">
            <Select
              mode="multiple"
              showSearch
              optionFilterProp="label"
              placeholder="Không bắt buộc"
              options={inStock.map((x) => ({
                value: x.id,
                label: `${x.tenThietBi} | ${x.serialNumber}`
              }))}
            />
          </Form.Item>

          <Form.Item name="ghiChu" label="Ghi chú chung">
            <Input.TextArea rows={2} placeholder="Thông tin lô hàng, chứng từ..." />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Chi tiết phiếu nhập"
        open={!!detail}
        onCancel={() => setDetail(null)}
        footer={null}
        width={850}
      >
        {detail && (
          <>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Mã phiếu">{detail.phieu?.maPhieu}</Descriptions.Item>
              <Descriptions.Item label="Ngày nhập">{detail.phieu?.ngayNhap}</Descriptions.Item>
              <Descriptions.Item label="Người tạo">{detail.phieu?.nguoiTao || '—'}</Descriptions.Item>
              <Descriptions.Item label="Ghi chú">{detail.phieu?.ghiChu || '—'}</Descriptions.Item>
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
                { title: 'Vị trí kho', dataIndex: 'viTriKho' },
                {
                  title: 'Hạn bảo hành',
                  dataIndex: 'hanBaoHanh',
                  render: (value) => (value ? dayjs(value).format('DD/MM/YYYY') : '—')
                }
              ]}
            />
          </>
        )}
      </Modal>
    </div>
  );
}
