import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, message } from 'antd';
import { DatabaseOutlined, InboxOutlined, SendOutlined, WarningOutlined } from '@ant-design/icons';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const Dashboard = () => {
  const [stats, setStats] = useState({ total: 0, inStock: 0, issued: 0 });
  const [chartData, setChartData] = useState([]);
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
      data.forEach(item => {
        let brand = 'Khác';
        if (item.maThietBi.includes('MODEM') || item.tenThietBi.includes('iGate')) brand = 'iGate';
        else if (item.tenThietBi.includes('Huawei')) brand = 'Huawei';
        else if (item.tenThietBi.includes('Cisco')) brand = 'Cisco';
        brands[brand] = (brands[brand] || 0) + 1;
      });
      const chartArr = Object.keys(brands).map(key => ({ name: key, value: brands[key] }));
      setChartData(chartArr);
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

  return (
    <div>
      <h2 style={{ marginBottom: '24px', fontWeight: 'bold', fontSize: '24px' }}>Thống kê tổng quan</h2>
      
      <Row gutter={24}>
        <Col span={8}>
          <Card style={{ background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)' }}>
            <Statistic title={<span style={{ color: '#0369a1', fontWeight: 600 }}>Tổng thiết bị</span>} value={stats.total} valueStyle={{ color: '#0284c7', fontWeight: 'bold' }} prefix={<DatabaseOutlined />} />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)' }}>
            <Statistic title={<span style={{ color: '#15803d', fontWeight: 600 }}>Trong kho</span>} value={stats.inStock} valueStyle={{ color: '#16a34a', fontWeight: 'bold' }} prefix={<InboxOutlined />} />
          </Card>
        </Col>
        <Col span={8}>
          <Card style={{ background: 'linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)' }}>
            <Statistic title={<span style={{ color: '#b91c1c', fontWeight: 600 }}>Đã cấp phát</span>} value={stats.issued} valueStyle={{ color: '#dc2626', fontWeight: 'bold' }} prefix={<SendOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={24} style={{ marginTop: '24px' }}>
        <Col span={10}>
          <Card title="Tỷ lệ thiết bị theo Hãng" bordered={false} style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={chartData} cx="50%" cy="50%" outerRadius={100} fill="#8884d8" dataKey="value" label>
                  {chartData.map((entry, index) => (
                    <Cell key={'cell-' + index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        <Col span={14}>
          <Card title={<span><WarningOutlined style={{ color: '#f59e0b', marginRight: 8 }} />Cảnh báo sắp hết hạn bảo hành (30 ngày tới)</span>} bordered={false} style={{ height: 400 }}>
            <Table columns={warningColumns} dataSource={warnings} rowKey="id" pagination={{ pageSize: 5 }} size="small" />
          </Card>
        </Col>
      </Row>
    </div>
  );
};
export default Dashboard;
