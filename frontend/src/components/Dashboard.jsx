import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, message } from 'antd';
import { DatabaseOutlined, InboxOutlined, SendOutlined, WarningOutlined } from '@ant-design/icons';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { motion } from 'framer-motion';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const Dashboard = () => {
  const [stats, setStats] = useState({ total: 0, inStock: 0, issued: 0 });
  const [chartData, setChartData] = useState([]);
  const [barData, setBarData] = useState([]);
  const [warnings, setWarnings] = useState([]);

  useEffect(() => {
    axiosClient.get('/thiet-bi').then((res) => {
      const data = res.data;
      setStats({
        total: data.length,
        inStock: data.filter((x) => x.trangThai === 'TRONG_KHO').length,
        issued: data.filter((x) => x.trangThai === 'DA_CAP_PHAT').length
      });

      const brands = {};
      const types = {};
      data.forEach(item => {
        let brand = 'Khác';
        if (item.maThietBi.includes('MODEM') || item.tenThietBi.includes('iGate')) brand = 'iGate';
        else if (item.tenThietBi.includes('Huawei')) brand = 'Huawei';
        else if (item.tenThietBi.includes('Cisco')) brand = 'Cisco';
        brands[brand] = (brands[brand] || 0) + 1;

        types[item.loaiThietBi] = (types[item.loaiThietBi] || 0) + 1;
      });
      setChartData(Object.keys(brands).map(key => ({ name: key, value: brands[key] })));
      setBarData(Object.keys(types).map(key => ({ name: key, count: types[key] })));
    });

    axiosClient.get('/thiet-bi/canh-bao-bao-hanh').then((res) => {
      setWarnings(res.data);
    }).catch(() => message.error('Lỗi tải cảnh báo bảo hành'));
  }, []);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const warningColumns = [
    { title: 'Mã TB', dataIndex: 'maThietBi', key: 'maThietBi' },
    { title: 'Tên thiết bị', dataIndex: 'tenThietBi', key: 'tenThietBi' },
    { title: 'Hạn bảo hành', dataIndex: 'hanBaoHanh', key: 'hanBaoHanh', render: (text) => {
        const isExpired = dayjs(text).isBefore(dayjs());
        return <Tag color={isExpired ? 'red' : 'orange'}>{dayjs(text).format('DD/MM/YYYY')}</Tag>;
      } 
    },
  ];

  // Hiệu ứng đếm số cho Statistic
  const formatter = (value) => <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{value}</motion.span>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      <h2 style={{ marginBottom: '24px', fontWeight: 'bold', fontSize: '24px' }}>Thống kê tổng quan</h2>
      
      <Row gutter={24}>
        <Col span={8}>
          <motion.div whileHover={{ scale: 1.03, y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
            <Card style={{ background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)' }}>
              <Statistic title={<span style={{ color: '#0369a1', fontWeight: 600 }}>Tổng thiết bị</span>} value={stats.total} formatter={formatter} valueStyle={{ color: '#0284c7', fontWeight: 'bold' }} prefix={<DatabaseOutlined />} />
            </Card>
          </motion.div>
        </Col>
        <Col span={8}>
          <motion.div whileHover={{ scale: 1.03, y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
            <Card style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' }}>
              <Statistic title={<span style={{ color: '#15803d', fontWeight: 600 }}>Trong kho</span>} value={stats.inStock} formatter={formatter} valueStyle={{ color: '#16a34a', fontWeight: 'bold' }} prefix={<InboxOutlined />} />
            </Card>
          </motion.div>
        </Col>
        <Col span={8}>
          <motion.div whileHover={{ scale: 1.03, y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
            <Card style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)' }}>
              <Statistic title={<span style={{ color: '#b91c1c', fontWeight: 600 }}>Đã cấp phát</span>} value={stats.issued} formatter={formatter} valueStyle={{ color: '#dc2626', fontWeight: 'bold' }} prefix={<SendOutlined />} />
            </Card>
          </motion.div>
        </Col>
      </Row>

      <Row gutter={24} style={{ marginTop: '24px' }}>
        <Col span={10}>
          <motion.div initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2, type: 'spring' }}>
            <Card title="Tỷ lệ thiết bị theo Hãng" bordered={false} style={{ height: 400 }}>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie 
                    data={chartData} 
                    cx="50%" cy="50%" 
                    outerRadius={100} 
                    fill="#8884d8" 
                    dataKey="value" 
                    label
                    animationBegin={500}
                    animationDuration={1500}
                    animationEasing="ease-out"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={'cell-' + index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>
        </Col>
        <Col span={14}>
          <motion.div initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2, type: 'spring' }}>
            <Card title={<span><WarningOutlined style={{ color: '#f59e0b', marginRight: 8 }} />Cảnh báo sắp hết hạn bảo hành (30 ngày tới)</span>} bordered={false} style={{ height: 400 }}>
              <Table columns={warningColumns} dataSource={warnings} rowKey="id" pagination={{ pageSize: 5 }} size="small" />
            </Card>
          </motion.div>
        </Col>
      </Row>

      <Row gutter={24} style={{ marginTop: '24px' }}>
        <Col span={24}>
          <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4, type: 'spring' }}>
            <Card title="Thống kê số lượng theo Loại thiết bị" bordered={false}>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                  <Bar 
                    dataKey="count" 
                    fill="#3b82f6" 
                    radius={[8, 8, 0, 0]} 
                    barSize={50} 
                    animationBegin={800}
                    animationDuration={1200}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>
        </Col>
      </Row>
    </motion.div>
  );
};
export default Dashboard;