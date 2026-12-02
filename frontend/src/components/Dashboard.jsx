import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, message, Spin } from 'antd';
import {
  DatabaseOutlined,
  InboxOutlined,
  SendOutlined,
  WarningOutlined,
  AppstoreOutlined,
  CalendarOutlined,
  ArrowUpOutlined
} from '@ant-design/icons';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { motion } from 'framer-motion';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const COLORS = ['#1677ff', '#13b981', '#f59e0b', '#8b5cf6', '#ec4899'];

const Dashboard = () => {
  const [stats, setStats] = useState({
    total: 0,
    inStock: 0,
    issued: 0
  });

  const [chartData, setChartData] = useState([]);
  const [barData, setBarData] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [deviceRes, warningRes] = await Promise.all([
          axiosClient.get('/thiet-bi'),
          axiosClient.get('/thiet-bi/canh-bao-bao-hanh')
        ]);

        const data = Array.isArray(deviceRes.data)
          ? deviceRes.data
          : [];

        const warningData = Array.isArray(warningRes.data)
          ? warningRes.data
          : [];

        setStats({
          total: data.length,
          inStock: data.filter(
            x => x.trangThai === 'TRONG_KHO'
          ).length,
          issued: data.filter(
            x => x.trangThai === 'DA_CAP_PHAT'
          ).length
        });

        setWarnings(warningData);

        // Thống kê theo hãng
        const brands = {};

        // Thống kê theo loại thiết bị
        const types = {};

        data.forEach(item => {
          const ma = (item.maThietBi || '').toUpperCase();
          const ten = (item.tenThietBi || '').toUpperCase();

          let brand = 'Khác';

          if (ma.includes('MODEM') || ten.includes('IGATE')) {
            brand = 'iGate';
          } else if (ten.includes('HUAWEI')) {
            brand = 'Huawei';
          } else if (ten.includes('CISCO')) {
            brand = 'Cisco';
          }

          brands[brand] = (brands[brand] || 0) + 1;

          const type = item.loaiThietBi || 'Chưa phân loại';
          types[type] = (types[type] || 0) + 1;
        });

        setChartData(
          Object.keys(brands).map(key => ({
            name: key,
            value: brands[key]
          }))
        );

        setBarData(
          Object.keys(types).map(key => ({
            name: key,
            count: types[key]
          }))
        );

      } catch (error) {
        message.error('Không thể tải dữ liệu tổng quan!');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const warningColumns = [
    {
      title: 'MÃ THIẾT BỊ',
      dataIndex: 'maThietBi',
      key: 'maThietBi',
      width: 150,
      render: text => (
        <span style={{ fontWeight: 600, color: '#334155' }}>
          {text}
        </span>
      )
    },
    {
      title: 'TÊN THIẾT BỊ',
      dataIndex: 'tenThietBi',
      key: 'tenThietBi',
      render: text => (
        <span style={{ color: '#475569' }}>{text}</span>
      )
    },
    {
      title: 'HẠN BẢO HÀNH',
      dataIndex: 'hanBaoHanh',
      key: 'hanBaoHanh',
      width: 160,
      render: text => {
        const isExpired = dayjs(text).isBefore(dayjs(), 'day');

        return (
          <Tag
            color={isExpired ? 'red' : 'orange'}
            style={{
              borderRadius: 6,
              padding: '3px 10px',
              fontWeight: 600
            }}
          >
            {dayjs(text).format('DD/MM/YYYY')}
          </Tag>
        );
      }
    }
  ];

  const statCards = [
    {
      title: 'Tổng thiết bị',
      value: stats.total,
      icon: <DatabaseOutlined />,
      color: '#1677ff',
      bg: '#eaf3ff',
      description: 'Tổng số thiết bị trong hệ thống'
    },
    {
      title: 'Thiết bị trong kho',
      value: stats.inStock,
      icon: <InboxOutlined />,
      color: '#16a36a',
      bg: '#e8f8f0',
      description: 'Thiết bị hiện đang lưu kho'
    },
    {
      title: 'Đã cấp phát',
      value: stats.issued,
      icon: <SendOutlined />,
      color: '#e58a16',
      bg: '#fff5e6',
      description: 'Thiết bị đã được cấp phát'
    },
    {
      title: 'Cảnh báo bảo hành',
      value: warnings.length,
      icon: <WarningOutlined />,
      color: '#dc4545',
      bg: '#fff0f0',
      description: 'Thiết bị cần theo dõi bảo hành'
    }
  ];

  const panelStyle = {
    borderRadius: 12,
    border: '1px solid #edf0f5',
    boxShadow: '0 3px 15px rgba(15, 23, 42, 0.035)',
    height: '100%'
  };

  return (
    <div
      style={{
        padding: '4px 2px 24px',
        background: '#f8fafc',
        minHeight: '100%'
      }}
    >
      {/* PAGE HEADER */}
      <div
        style={{
          marginBottom: 26,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div>
          <h2
            style={{
              fontSize: 25,
              fontWeight: 700,
              color: '#172b4d',
              margin: 0
            }}
          >
            Tổng quan hệ thống
          </h2>

          <p
            style={{
              color: '#8492a6',
              fontSize: 13,
              margin: '7px 0 0'
            }}
          >
            Theo dõi tình hình quản lý kho thiết bị mạng VNPT
          </p>
        </div>

        <Tag
          color="blue"
          style={{
            padding: '7px 13px',
            borderRadius: 7,
            fontSize: 12,
            fontWeight: 600
          }}
        >
          <CalendarOutlined style={{ marginRight: 6 }} />
          {dayjs().format('DD/MM/YYYY')}
        </Tag>
      </div>

      <Spin spinning={loading} tip="Đang tải dữ liệu...">
        {/* STATISTIC CARDS */}
        <Row gutter={[18, 18]}>
          {statCards.map((item, index) => (
            <Col xs={24} sm={12} xl={6} key={item.title}>
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                whileHover={{
                  y: -4,
                  transition: { duration: 0.2 }
                }}
              >
                <Card
                  bordered={false}
                  style={{
                    borderRadius: 12,
                    border: '1px solid #edf0f5',
                    boxShadow: '0 3px 15px rgba(15,23,42,0.035)',
                    height: '100%'
                  }}
                  styles={{ body: { padding: '22px 20px' } }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start'
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          color: '#64748b',
                          fontSize: 13,
                          fontWeight: 600,
                          marginBottom: 13
                        }}
                      >
                        {item.title}
                      </div>

                      <Statistic
                        value={item.value}
                        valueStyle={{
                          fontSize: 30,
                          fontWeight: 700,
                          color: '#172b4d'
                        }}
                      />

                      <div
                        style={{
                          color: '#94a3b8',
                          fontSize: 11,
                          marginTop: 9
                        }}
                      >
                        {item.description}
                      </div>
                    </div>

                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: item.bg,
                        color: item.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 23
                      }}
                    >
                      {item.icon}
                    </div>
                  </div>
                </Card>
              </motion.div>
            </Col>
          ))}
        </Row>

        {/* CHARTS AND WARRANTY */}
        <Row gutter={[18, 18]} style={{ marginTop: 22 }}>
          <Col xs={24} xl={10}>
            <motion.div
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              style={{ height: '100%' }}
            >
              <Card
                title={
                  <span style={{ fontWeight: 700, color: '#26364b' }}>
                    <AppstoreOutlined
                      style={{ color: '#1677ff', marginRight: 9 }}
                    />
                    Cơ cấu thiết bị theo hãng
                  </span>
                }
                bordered={false}
                style={panelStyle}
              >
                <div style={{ height: 310 }}>
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="46%"
                          innerRadius={65}
                          outerRadius={100}
                          paddingAngle={4}
                          dataKey="value"
                          nameKey="name"
                        >
                          {chartData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            borderRadius: 8,
                            border: 'none',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                          }}
                        />

                        <Legend
                          verticalAlign="bottom"
                          iconType="circle"
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div
                      style={{
                        height: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        color: '#94a3b8'
                      }}
                    >
                      Chưa có dữ liệu thống kê
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          </Col>

          <Col xs={24} xl={14}>
            <motion.div
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              style={{ height: '100%' }}
            >
              <Card
                title={
                  <span style={{ fontWeight: 700, color: '#26364b' }}>
                    <WarningOutlined
                      style={{ color: '#f59e0b', marginRight: 9 }}
                    />
                    Theo dõi hạn bảo hành
                  </span>
                }
                extra={
                  <Tag color="orange" style={{ borderRadius: 6 }}>
                    30 ngày tới
                  </Tag>
                }
                bordered={false}
                style={panelStyle}
              >
                <Table
                  columns={warningColumns}
                  dataSource={warnings}
                  rowKey="id"
                  pagination={{
                    pageSize: 5,
                    size: 'small',
                    showSizeChanger: false
                  }}
                  size="middle"
                  locale={{
                    emptyText: 'Không có thiết bị cần cảnh báo bảo hành'
                  }}
                  scroll={{ x: 450 }}
                />
              </Card>
            </motion.div>
          </Col>
        </Row>

        {/* DEVICE TYPE STATISTICS */}
        <Row gutter={[18, 18]} style={{ marginTop: 22 }}>
          <Col span={24}>
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <Card
                title={
                  <span style={{ fontWeight: 700, color: '#26364b' }}>
                    <DatabaseOutlined
                      style={{ color: '#1677ff', marginRight: 9 }}
                    />
                    Thống kê số lượng theo loại thiết bị
                  </span>
                }
                bordered={false}
                style={panelStyle}
              >
                <div style={{ height: 320 }}>
                  {barData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={barData}
                        margin={{
                          top: 15,
                          right: 20,
                          left: 0,
                          bottom: 10
                        }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#edf1f7"
                        />

                        <XAxis
                          dataKey="name"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: '#64748b',
                            fontSize: 12
                          }}
                        />

                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: '#94a3b8',
                            fontSize: 12
                          }}
                        />

                        <Tooltip
                          cursor={{ fill: '#f1f5f9' }}
                          contentStyle={{
                            borderRadius: 8,
                            border: 'none',
                            boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                          }}
                        />

                        <Bar
                          dataKey="count"
                          name="Số lượng thiết bị"
                          fill="#1677ff"
                          radius={[7, 7, 0, 0]}
                          barSize={48}
                          animationDuration={1200}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div
                      style={{
                        height: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        color: '#94a3b8'
                      }}
                    >
                      Chưa có dữ liệu thống kê
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          </Col>
        </Row>

        {/* FOOTER INFORMATION */}
        <div
          style={{
            textAlign: 'center',
            padding: '22px 0 5px',
            color: '#94a3b8',
            fontSize: 12
          }}
        >
          VNPT INVENTORY - Hệ thống quản lý kho thiết bị mạng
        </div>
      </Spin>
    </div>
  );
};

export default Dashboard;