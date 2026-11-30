import React, { useState } from 'react';
import { Card, Form, Input, Button, message } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';

const Login = ({ onLoginSuccess }) => {
  const onFinish = (values) => {
    if (values.username === 'admin' && values.password === '123') {
      message.success('Đăng nhập thành công!');
      onLoginSuccess();
    } else {
      message.error('Sai tài khoản hoặc mật khẩu! (admin / 123)');
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' }}>
      <Card style={{ width: 400, borderRadius: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h2 style={{ fontWeight: 'bold', color: '#1e293b' }}>VNPT INVENTORY</h2>
          <p style={{ color: '#64748b' }}>Hệ thống Quản lý Kho Thiết bị Mạng</p>
        </div>
        <Form name="login" onFinish={onFinish}>
          <Form.Item name="username" rules={[{ required: true, message: 'Nhập tài khoản!' }]}>
            <Input prefix={<UserOutlined />} placeholder="Tài khoản (admin)" size="large" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: 'Nhập mật khẩu!' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu (123)" size="large" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large" style={{ background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)', border: 'none' }}>
              Đăng Nhập
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};
export default Login;