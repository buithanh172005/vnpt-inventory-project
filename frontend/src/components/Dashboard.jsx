import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Card,
    Col,
    Empty,
    Row,
    Skeleton,
    Table,
    Tag,
    Tooltip,
} from 'antd';
import {
    AppstoreOutlined,
    ArrowDownOutlined,
    ArrowUpOutlined,
    CalendarOutlined,
    DatabaseOutlined,
    InboxOutlined,
    SendOutlined,
    WarningOutlined,
} from '@ant-design/icons';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip as ChartTooltip,
    XAxis,
    YAxis,
} from 'recharts';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const COLORS = ['#1677ff', '#13b8a6', '#f5a623', '#8b7cf6', '#ef6b82'];

const getRows = (response) => {
    const data = response?.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.result)) return data.result;
    return [];
};

const formatNumber = (value) =>
    new Intl.NumberFormat('vi-VN').format(Number(value || 0));

const Dashboard = () => {
    const [devices, setDevices] = useState([]);
    const [warnings, setWarnings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    useEffect(() => {
        let active = true;

        const loadDashboard = async () => {
            setLoading(true);
            setLoadError('');

            try {
                const results = await Promise.allSettled([
                    axiosClient.get('/thiet-bi'),
                    axiosClient.get('/thiet-bi/canh-bao-bao-hanh'),
                ]);

                if (!active) return;

                if (results[0].status === 'fulfilled') {
                    setDevices(getRows(results[0].value));
                } else {
                    setDevices([]);
                    setLoadError('Không thể tải danh sách thiết bị. Vui lòng kiểm tra kết nối máy chủ.');
                }

                if (results[1].status === 'fulfilled') {
                    setWarnings(getRows(results[1].value));
                } else {
                    setWarnings([]);
                }
            } catch (error) {
                if (active) {
                    setLoadError('Đã xảy ra lỗi khi tải dữ liệu tổng quan.');
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        loadDashboard();

        return () => {
            active = false;
        };
    }, []);

    const stats = useMemo(() => {
        const total = devices.length;
        const inStock = devices.filter((item) =>
            String(item.trangThai || '').toUpperCase().includes('TRONG_KHO')
        ).length;
        const issued = devices.filter((item) =>
            String(item.trangThai || '').toUpperCase().includes('DA_CAP_PHAT')
        ).length;

        return { total, inStock, issued, warning: warnings.length };
    }, [devices, warnings]);

    const pieData = useMemo(() => {
        const result = [
            { name: 'Trong kho', value: stats.inStock },
            { name: 'Đã cấp phát', value: stats.issued },
        ];

        const other = Math.max(0, stats.total - stats.inStock - stats.issued);
        if (other > 0) result.push({ name: 'Khác', value: other });

        return result.filter((item) => item.value > 0);
    }, [stats]);

    const brandData = useMemo(() => {
        const groups = {};

        devices.forEach((item) => {
            const brand = item.thuongHieu || item.hangSanXuat || item.nhaSanXuat || 'Khác';
            groups[brand] = (groups[brand] || 0) + 1;
        });

        return Object.entries(groups)
            .map(([name, total]) => ({ name, total }))
            .sort((a, b) => b.total - a.total)
            .slice(0, 6);
    }, [devices]);

    const warningColumns = [
        {
            title: 'Mã thiết bị',
            dataIndex: 'maThietBi',
            key: 'maThietBi',
            render: (value) => <span className="dashboard-code">{value || '—'}</span>,
        },
        {
            title: 'Tên thiết bị',
            dataIndex: 'tenThietBi',
            key: 'tenThietBi',
            ellipsis: true,
            render: (value) => <span className="dashboard-device-name">{value || 'Chưa có tên'}</span>,
        },
        {
            title: 'Hạn bảo hành',
            dataIndex: 'hanBaoHanh',
            key: 'hanBaoHanh',
            render: (value) => {
                if (!value) return '—';
                const expired = dayjs(value).isBefore(dayjs(), 'day');
                return (
                    <Tag color={expired ? 'red' : 'orange'}>
                        {dayjs(value).format('DD/MM/YYYY')}
                    </Tag>
                );
            },
        },
    ];

    const statCards = [
        {
            label: 'Tổng thiết bị',
            value: stats.total,
            icon: <DatabaseOutlined />,
            className: 'stat-blue',
            note: 'Tổng thiết bị trong hệ thống',
        },
        {
            label: 'Thiết bị trong kho',
            value: stats.inStock,
            icon: <InboxOutlined />,
            className: 'stat-green',
            note: 'Sẵn sàng cấp phát',
        },
        {
            label: 'Đã cấp phát',
            value: stats.issued,
            icon: <SendOutlined />,
            className: 'stat-purple',
            note: 'Đang được sử dụng',
        },
        {
            label: 'Cảnh báo bảo hành',
            value: stats.warning,
            icon: <WarningOutlined />,
            className: 'stat-orange',
            note: 'Thiết bị cần theo dõi',
        },
    ];

    return (
        <div className="dashboard-page">
            <div className="dashboard-toolbar">
                <div>
                    <div className="dashboard-eyebrow">INVENTORY ANALYTICS</div>
                    <div className="dashboard-subtitle">
                        Theo dõi tình trạng và hiệu suất quản lý kho thiết bị
                    </div>
                </div>
                <div className="dashboard-updated">
                    <CalendarOutlined />
                    <span>{dayjs().format('DD/MM/YYYY')}</span>
                </div>
            </div>

            {loadError && (
                <Alert
                    type="warning"
                    showIcon
                    message={loadError}
                    className="dashboard-alert"
                />
            )}

            <Row gutter={[16, 16]} className="dashboard-stats">
                {statCards.map((item, index) => (
                    <Col xs={24} sm={12} xl={6} key={item.label}>
                        <Card
                            bordered={false}
                            className={`dashboard-stat-card ${item.className}`}
                            style={{ '--stagger': index }}
                        >
                            <div className="dashboard-stat-top">
                                <span className="dashboard-stat-label">{item.label}</span>
                                <span className="dashboard-stat-icon">{item.icon}</span>
                            </div>
                            {loading ? (
                                <Skeleton active title={false} paragraph={{ rows: 1 }} />
                            ) : (
                                <div className="dashboard-stat-value">
                                    {formatNumber(item.value)}
                                </div>
                            )}
                            <div className="dashboard-stat-note">{item.note}</div>
                        </Card>
                    </Col>
                ))}
            </Row>

            <Row gutter={[16, 16]} className="dashboard-charts">
                <Col xs={24} xl={10}>
                    <Card
                        bordered={false}
                        className="dashboard-panel dashboard-chart-card"
                        title={
                            <div className="dashboard-panel-heading">
                                <div>
                                    <div className="dashboard-panel-title">Cơ cấu thiết bị</div>
                                    <div className="dashboard-panel-description">
                                        Phân bổ theo trạng thái hiện tại
                                    </div>
                                </div>
                                <Tooltip title="Dữ liệu lấy từ danh sách thiết bị">
                                    <AppstoreOutlined className="dashboard-panel-icon" />
                                </Tooltip>
                            </div>
                        }
                    >
                        {loading ? (
                            <Skeleton active paragraph={{ rows: 5 }} />
                        ) : pieData.length ? (
                            <div className="dashboard-pie-layout">
                                <div className="dashboard-pie-visual">
                                    <ResponsiveContainer width="100%" height={235}>
                                        <PieChart>
                                            <Pie
                                                data={pieData}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={66}
                                                outerRadius={94}
                                                paddingAngle={4}
                                                stroke="none"
                                                isAnimationActive
                                                animationBegin={100}
                                                animationDuration={950}
                                                animationEasing="ease-out"
                                            >
                                                {pieData.map((entry, index) => (
                                                    <Cell
                                                        key={entry.name}
                                                        fill={COLORS[index % COLORS.length]}
                                                    />
                                                ))}
                                            </Pie>
                                            <ChartTooltip
                                                formatter={(value) => [formatNumber(value), 'Thiết bị']}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="dashboard-pie-center">
                                        <strong>{formatNumber(stats.total)}</strong>
                                        <span>Tổng thiết bị</span>
                                    </div>
                                </div>
                                <div className="dashboard-legend">
                                    {pieData.map((item, index) => (
                                        <div className="dashboard-legend-item" key={item.name}>
                                            <span
                                                className="dashboard-legend-dot"
                                                style={{ background: COLORS[index % COLORS.length] }}
                                            />
                                            <span>{item.name}</span>
                                            <strong>{formatNumber(item.value)}</strong>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <Empty description="Chưa có dữ liệu thiết bị" />
                        )}
                    </Card>
                </Col>

                <Col xs={24} xl={14}>
                    <Card
                        bordered={false}
                        className="dashboard-panel dashboard-chart-card"
                        title={
                            <div className="dashboard-panel-heading">
                                <div>
                                    <div className="dashboard-panel-title">Thiết bị theo thương hiệu</div>
                                    <div className="dashboard-panel-description">
                                        Nhóm thương hiệu có số lượng thiết bị nhiều nhất
                                    </div>
                                </div>
                                <AppstoreOutlined className="dashboard-panel-icon" />
                            </div>
                        }
                    >
                        {loading ? (
                            <Skeleton active paragraph={{ rows: 5 }} />
                        ) : brandData.length ? (
                            <ResponsiveContainer width="100%" height={260}>
                                <BarChart
                                    data={brandData}
                                    margin={{ top: 12, right: 12, left: -18, bottom: 4 }}
                                    barCategoryGap="30%"
                                >
                                    <CartesianGrid stroke="#eaf0f7" vertical={false} />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#7b8ba3', fontSize: 11 }}
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#7b8ba3', fontSize: 11 }}
                                    />
                                    <ChartTooltip
                                        cursor={{ fill: '#eff5ff' }}
                                        formatter={(value) => [formatNumber(value), 'Số thiết bị']}
                                    />
                                    <Bar
                                        dataKey="total"
                                        name="Thiết bị"
                                        fill="#1677ff"
                                        radius={[7, 7, 0, 0]}
                                        maxBarSize={46}
                                        isAnimationActive
                                        animationBegin={150}
                                        animationDuration={850}
                                        animationEasing="ease-out"
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <Empty description="Chưa có dữ liệu thương hiệu" />
                        )}
                    </Card>
                </Col>
            </Row>

            <Card
                bordered={false}
                className="dashboard-panel dashboard-warning-panel"
                title={
                    <div className="dashboard-panel-heading">
                        <div>
                            <div className="dashboard-panel-title">Theo dõi bảo hành</div>
                            <div className="dashboard-panel-description">
                                Danh sách thiết bị cần chú ý về thời hạn bảo hành
                            </div>
                        </div>
                        <Tag color="orange">{formatNumber(stats.warning)} thiết bị</Tag>
                    </div>
                }
            >
                <Table
                    columns={warningColumns}
                    dataSource={warnings}
                    rowKey={(record, index) => record.id || record.maThietBi || index}
                    loading={loading}
                    pagination={{ pageSize: 5, showSizeChanger: false }}
                    locale={{ emptyText: <Empty description="Không có thiết bị cần cảnh báo" /> }}
                    scroll={{ x: 520 }}
                    size="middle"
                />
            </Card>
        </div>
    );
};

export default Dashboard;