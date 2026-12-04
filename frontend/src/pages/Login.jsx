import { useState } from 'react';
import { Form, Input, Button } from 'antd';
import { LockOutlined, UserOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import api from '../api/client';
import { useAuth, useNotify } from '../context';
import '../styles/login.css';

const SHOW_DEMO = import.meta.env.VITE_HIDE_DEMO !== 'true';
const DEMO = [['admin', 'Quản trị'], ['truongkho', 'Trưởng kho'], ['thukho', 'Thủ kho'], ['kythuat01', 'Kỹ thuật viên']];

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const { login } = useAuth();
  const notify = useNotify();

  const onFinish = async (v) => {
    setLoading(true);
    try {
      const r = await api.post('/auth/login', { username: v.username.trim(), password: v.password });
      login(r.data.token, r.data.user);
      notify.ok(`Xin chào ${r.data.user.hoTen || r.data.user.tenDangNhap}!`);
    } catch (e) {
      notify.err(e, 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vnpt-login-page">
      <div className="vnpt-login-container">
        <div className="vnpt-login-shell">
          {/* Cot trai: Banner thuong hieu & minh hoa ha tang mang */}
          <div className="vnpt-login-hero">
            <div className="vnpt-hero-bg-glow" />
            <div className="vnpt-hero-wave" />

            <div className="vnpt-hero-brand">
              <div className="vnpt-hero-logo-mark">
                <img src="/logo-vnpt.png" alt="VNPT" />
              </div>
              <span>VNPT</span>
            </div>

            <div className="vnpt-hero-copy">
              <h1>VNPT INVENTORY</h1>
              <p className="vnpt-hero-subtitle">
                HỆ THỐNG QUẢN LÝ KHO THIẾT BỊ MẠNG
              </p>
            </div>

            {/* Minh hoa Isometric thiet bi mang */}
            <div className="vnpt-hero-illustration" aria-hidden="true">
              <svg viewBox="0 0 420 230" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="rackTop" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="100%" stopColor="#cfe3ff" />
                  </linearGradient>
                  <linearGradient id="rackSide" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9ec5ff" />
                    <stop offset="100%" stopColor="#4f8ef7" />
                  </linearGradient>
                  <linearGradient id="glowBeam" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Duong ket noi mach mang */}
                <path
                  d="M115 152 L175 182 L265 136 M175 120 L235 150 L295 120 M145 96 L205 126"
                  stroke="#60a5fa"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  opacity="0.75"
                />

                {/* Cum Server Rack 1 */}
                <g transform="translate(225, 34)">
                  <rect x="6" y="-26" width="32" height="28" fill="url(#glowBeam)" />
                  <polygon points="22,0 44,11 22,22 0,11" fill="url(#rackTop)" />
                  <polygon points="0,11 22,22 22,74 0,63" fill="#dbeafe" />
                  <polygon points="22,22 44,11 44,63 22,74" fill="url(#rackSide)" />
                  <line x1="5" y1="24" x2="17" y2="30" stroke="#2563eb" strokeWidth="2" />
                  <line x1="5" y1="35" x2="17" y2="41" stroke="#2563eb" strokeWidth="2" />
                  <line x1="5" y1="46" x2="17" y2="52" stroke="#2563eb" strokeWidth="2" />
                </g>

                {/* Cum Server Rack 2 */}
                <g transform="translate(274, 58)">
                  <rect x="6" y="-26" width="32" height="28" fill="url(#glowBeam)" />
                  <polygon points="22,0 44,11 22,22 0,11" fill="url(#rackTop)" />
                  <polygon points="0,11 22,22 22,74 0,63" fill="#dbeafe" />
                  <polygon points="22,22 44,11 44,63 22,74" fill="url(#rackSide)" />
                  <line x1="5" y1="24" x2="17" y2="30" stroke="#2563eb" strokeWidth="2" />
                  <line x1="5" y1="35" x2="17" y2="41" stroke="#2563eb" strokeWidth="2" />
                  <line x1="5" y1="46" x2="17" y2="52" stroke="#2563eb" strokeWidth="2" />
                </g>

                {/* Router Wi-Fi */}
                <g transform="translate(112, 62)">
                  <polygon points="28,16 56,30 28,44 0,30" fill="url(#rackTop)" />
                  <polygon points="0,30 28,44 28,56 0,42" fill="#e0f2fe" />
                  <polygon points="28,44 56,30 56,42 28,56" fill="#60a5fa" />
                  <line x1="16" y1="22" x2="16" y2="0" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                  <line x1="40" y1="22" x2="40" y2="0" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                </g>

                {/* Core Switch trung tam */}
                <g transform="translate(154, 108)">
                  <polygon points="44,0 88,22 44,44 0,22" fill="url(#rackTop)" />
                  <polygon points="0,22 44,44 44,58 0,36" fill="#dbeafe" />
                  <polygon points="44,44 88,22 88,36 44,58" fill="#3b82f6" />
                  <circle cx="14" cy="34" r="2" fill="#22c55e" />
                  <circle cx="22" cy="38" r="2" fill="#22c55e" />
                  <circle cx="30" cy="42" r="2" fill="#38bdf8" />
                </g>

                {/* Modem / ONT */}
                <g transform="translate(82, 134)">
                  <polygon points="32,0 64,16 32,32 0,16" fill="url(#rackTop)" />
                  <polygon points="0,16 32,32 32,44 0,28" fill="#e2e8f0" />
                  <polygon points="32,32 64,16 64,28 32,44" fill="#4f46e5" />
                  <path d="M24 -4 Q32 -12 40 -4" stroke="#38bdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                  <path d="M19 -10 Q32 -22 45 -10" stroke="#38bdf8" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
                </g>

                {/* Laptop giam sat */}
                <g transform="translate(238, 146)">
                  <polygon points="34,18 68,35 34,52 0,35" fill="#e2e8f0" />
                  <polygon points="34,18 68,35 68,10 34,-7" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="1.5" />
                </g>
              </svg>
            </div>

            <div className="vnpt-hero-footer">
              Nhập - xuất - tồn tự động, quét mã QR, cảnh báo bảo hành & tồn kho theo thời gian thực
            </div>
          </div>

          {/* Cot phai: Card dang nhap */}
          <div className="vnpt-login-right">
            <div className="vnpt-login-card">
              <div className="vnpt-login-card-brand">
                <div className="vnpt-login-card-icon">
                  <img src="/logo-vnpt.png" alt="VNPT" />
                </div>
                <span>VNPT</span>
              </div>

              <div className="vnpt-login-heading">
                <h2>Đăng nhập hệ thống</h2>
                <p>Sử dụng tài khoản được quản trị viên cấp</p>
              </div>

              <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false}>
                <Form.Item
                  name="username"
                  rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
                >
                  <Input
                    size="large"
                    placeholder="Tên đăng nhập"
                    prefix={<UserOutlined />}
                  />
                </Form.Item>

                <Form.Item
                  name="password"
                  rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
                >
                  <Input.Password
                    size="large"
                    placeholder="Mật khẩu"
                    prefix={<LockOutlined />}
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  size="large"
                  loading={loading}
                  className="vnpt-login-submit"
                >
                  ĐĂNG NHẬP
                </Button>
              </Form>

              {SHOW_DEMO && (
                <div className="vnpt-login-demo">
                  Tài khoản dùng thử (mật khẩu <b>Vnpt@2026demo</b>):
                  <div className="accts">
                    {DEMO.map(([u, label]) => (
                      <button type="button" key={u} onClick={() => form.setFieldsValue({ username: u, password: 'Vnpt@2026demo' })}>{label}</button>
                    ))}
                  </div>
                </div>
              )}

              <div className="vnpt-login-security">
                <SafetyCertificateOutlined />
                <span>Kết nối được bảo vệ bằng tài khoản hệ thống</span>
              </div>
            </div>

            <div className="vnpt-login-footer">
              VNPT INVENTORY © {new Date().getFullYear()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
