import React from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  message
} from 'antd';

import {
  LockOutlined,
  UserOutlined,
  DatabaseOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons';

const Login = ({ onLoginSuccess }) => {

  const onFinish = (values) => {
    // Giữ nguyên cơ chế đăng nhập hiện tại.
    // Phân quyền thật sẽ được triển khai ở đợt bảo mật backend.

    if (
      values.username === 'admin' &&
      values.password === '123'
    ) {
      message.success('Đăng nhập thành công!');
      onLoginSuccess();
    } else {
      message.error('Tên đăng nhập hoặc mật khẩu không chính xác!');
    }
  };

  return (
    <div className="vnpt-login-page">

      <div className="vnpt-login-decoration">
        <div className="vnpt-login-circle circle-one" />
        <div className="vnpt-login-circle circle-two" />
      </div>

      <div className="vnpt-login-wrapper">

        <div className="vnpt-login-brand">
          <div className="vnpt-login-logo">
            <DatabaseOutlined />
          </div>

          <h1>VNPT INVENTORY</h1>

          <p>HỆ THỐNG QUẢN LÝ KHO THIẾT BỊ MẠNG</p>
        </div>

        <Card className="vnpt-login-card" bordered={false}>

          <div className="vnpt-login-heading">
            <h2>Đăng nhập hệ thống</h2>
            <p>Vui lòng nhập thông tin tài khoản của bạn</p>
          </div>

          <Form
            name="vnpt-login"
            layout="vertical"
            onFinish={onFinish}
            autoComplete="on"
            requiredMark={false}
          >

            <Form.Item
              name="username"
              label="Tên đăng nhập"
              rules={[
                {
                  required: true,
                  message: 'Vui lòng nhập tên đăng nhập!'
                }
              ]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                placeholder="Nhập tên đăng nhập"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[
                {
                  required: true,
                  message: 'Vui lòng nhập mật khẩu!'
                }
              ]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                placeholder="Nhập mật khẩu"
              />
            </Form.Item>

            <Form.Item style={{ marginTop: 25, marginBottom: 15 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                className="vnpt-login-submit"
              >
                ĐĂNG NHẬP
              </Button>
            </Form.Item>

          </Form>

          <div className="vnpt-login-security">
            <SafetyCertificateOutlined />
            <span>Hệ thống quản lý nội bộ</span>
          </div>

        </Card>

        <div className="vnpt-login-footer">
          VNPT INVENTORY © {new Date().getFullYear()}
          <br />
          Hệ thống quản lý kho thiết bị mạng
        </div>

      </div>
    </div>
  );
};

export default Login;