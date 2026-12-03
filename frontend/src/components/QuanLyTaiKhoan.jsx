import React, { useEffect, useState } from 'react';
import {
  Button, Card, Form, Input, Modal, Select, Space, Switch,
  Table, message, Tag, Row, Col, Empty
} from 'antd';
import { PlusOutlined, ReloadOutlined, UserOutlined } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';

const roleLabels = {
  ADMIN: { text: 'Quản trị viên', color: 'geekblue' },
  WAREHOUSE: { text: 'Thủ kho', color: 'cyan' },
  TECHNICIAN: { text: 'Nhân viên kỹ thuật', color: 'purple' },
};

export default function QuanLyTaiKhoan() {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const r = await axiosClient.get('/admin/users');
      setRows(Array.isArray(r.data) ? r.data : []);
    } catch (e) {
      message.error(e.response?.data?.message || 'Không tải được tài khoản');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (v) => {
    try {
      await axiosClient.post('/admin/users', v);
      message.success('Đã tạo tài khoản');
      setOpen(false);
      form.resetFields();
      load();
    } catch (e) {
      message.error(e.response?.data?.message || 'Không tạo được tài khoản');
    }
  };

  const toggle = async (r, checked) => {
    try {
      await axiosClient.put(`/admin/users/${r.id}`, { kichHoat: checked });
      load();
    } catch {
      message.error('Không cập nhật được tài khoản');
    }
  };

  const columns = [
    {
      title: 'Tên đăng nhập',
      dataIndex: 'tenDangNhap',
      render: (v) => (
        <Space>
          <UserOutlined style={{ color: '#1677ff' }} />
          <strong>{v}</strong>
        </Space>
      ),
    },
    {
      title: 'Vai trò',
      dataIndex: 'vaiTro',
      render: (v) => {
        const info = roleLabels[v] || { text: v, color: 'default' };
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'ngayTao',
      render: (v) => (v ? new Date(v).toLocaleString('vi-VN') : '—'),
    },
    {
      title: 'Trạng thái kích hoạt',
      dataIndex: 'kichHoat',
      width: 170,
      render: (v, r) => <Switch checked={v} onChange={(x) => toggle(r, x)} />,
    },
  ];

  return (
    <div>
      <Card className="vnpt-surface-card vnpt-toolbar-card">
        <Row align="middle" justify="space-between" gutter={[12, 12]}>
          <Col>
            <span style={{ color: '#64748b', fontSize: 13 }}>
              Tổng số tài khoản hệ thống: <strong>{rows.length}</strong>
            </span>
          </Col>
          <Col>
            <Space>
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
                Tạo tài khoản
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
          dataSource={rows}
          loading={loading}
          locale={{
            emptyText: (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có tài khoản" />
            ),
          }}
        />
      </Card>

      <Modal
        title="Tạo tài khoản mới"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        okText="Tạo tài khoản"
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="tenDangNhap" label="Tên đăng nhập" rules={[{ required: true }]}>
            <Input placeholder="vd: thukho01" />
          </Form.Item>
          <Form.Item
            name="matKhau"
            label="Mật khẩu (ít nhất 12 ký tự)"
            rules={[{ required: true, min: 12, message: 'Mật khẩu tối thiểu 12 ký tự' }]}
          >
            <Input.Password placeholder="Nhập mật khẩu mạnh" />
          </Form.Item>
          <Form.Item name="vaiTro" label="Vai trò" initialValue="TECHNICIAN" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'ADMIN', label: 'Quản trị viên' },
                { value: 'WAREHOUSE', label: 'Thủ kho' },
                { value: 'TECHNICIAN', label: 'Nhân viên kỹ thuật' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
