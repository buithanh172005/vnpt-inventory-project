import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Row, Segmented, Skeleton, Space, Tag } from 'antd';
import {
  AlertOutlined, CheckCircleOutlined, ClockCircleOutlined, DatabaseOutlined, ExportOutlined, ImportOutlined,
  InboxOutlined, ReloadOutlined, RollbackOutlined, ScanOutlined, SendOutlined, ToolOutlined, WarningOutlined,
  TruckOutlined,
} from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import dayjs from 'dayjs';
import api from '../api/client';
import { KHO, QUAN_LY, useAuth, useNav } from '../context';
import { KpiCard, Mono, TxTag, useIsMobile } from '../components/common';
import { DEVICE_STATUS, STATUS_ORDER, fmtMoney, fmtMoneyShort, fmtNum, fromNow } from '../utils/format';

const SERIES = [
  { key: 'nhap', label: 'Nhập kho', color: '#257de0' },
  { key: 'xuat', label: 'Xuất cấp phát', color: '#f47230' },
  { key: 'thuHoi', label: 'Thu hồi', color: '#00b894' },
];
const AXIS = { fontSize: 12, fill: '#64748b' };
const ANIM = !window.__VNPT_LITE__;

function Tip({ active, payload, label, unit = 'thiết bị' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <div className="t">{label}</div>
      {payload.map((p) => (
        <div className="r" key={p.dataKey}><span><i style={{ background: p.color || p.payload?.fill }} />{p.name}</span><b>{fmtNum(p.value)} {unit}</b></div>
      ))}
    </div>
  );
}

function Legend({ items }) {
  return (
    <div className="chart-legend">
      {items.map((s) => <span key={s.key || s.label}><i style={{ background: s.color }} />{s.label}</span>)}
    </div>
  );
}

function greeting() {
  const h = dayjs().hour();
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

const TX_ICON = { NHAP_KHO: <ImportOutlined />, XUAT_KHO: <ExportOutlined />, THU_HOI: <RollbackOutlined />, GUI_BAO_HANH: <ToolOutlined />, NHAN_BAO_HANH: <ToolOutlined />, BAO_HONG: <WarningOutlined /> };

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [range, setRange] = useState(12);
  const { user, can } = useAuth();
  const { go } = useNav();
  const isMobile = useIsMobile();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setD((await api.get('/bao-cao/tong-quan')).data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const st = d?.theoTrangThai || {};
  const tong = d?.tongThietBi || 0;
  const canXuLy = (st.HONG || 0) + (st.DANG_BAO_HANH || 0);
  const trend = useMemo(() => (d?.xuHuong || []).slice(-range), [d, range]);
  const donut = STATUS_ORDER.map((k) => ({ key: k, name: DEVICE_STATUS[k].label, value: st[k] || 0, color: DEVICE_STATUS[k].hex })).filter((x) => x.value > 0);
  const byType = (d?.theoLoai || []).slice(0, 8);
  const donVi = d?.theoDonVi || [];
  const stockModels = (d?.tonTheoModel || []).slice().sort((a, b) => (a.tonKho / Math.max(1, a.tonToiThieu)) - (b.tonKho / Math.max(1, b.tonToiThieu)));

  const alerts = [];
  if (d) {
    (d.duoiMucToiThieu || []).forEach((m) => alerts.push({ level: 'error', icon: <InboxOutlined />, text: `${m.tenModel}: còn ${m.tonKho}/${m.tonToiThieu} (dưới định mức)`, to: 'danh-muc' }));
    if (d.sapHetBaoHanh) alerts.push({ level: 'warning', icon: <ClockCircleOutlined />, text: `${fmtNum(d.sapHetBaoHanh)} thiết bị hết bảo hành trong 30 ngày`, to: 'bao-cao' });
    if (st.HONG) alerts.push({ level: 'warning', icon: <WarningOutlined />, text: `${fmtNum(st.HONG)} thiết bị hỏng chờ gửi bảo hành / thanh lý`, to: 'xu-ly' });
    if (d.yeuCauChoDuyet) alerts.push({ level: 'info', icon: <SendOutlined />, text: `${d.yeuCauChoDuyet} yêu cầu cấp phát chờ duyệt`, to: 'yeu-cau' });
    if (d.yeuCauChoXuat) alerts.push({ level: 'info', icon: <ExportOutlined />, text: `${d.yeuCauChoXuat} yêu cầu đã duyệt, chờ xuất kho`, to: 'phieu-xuat' });
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-text">
          <h1>{greeting()}, {user?.hoTen?.split(' ').slice(-1)[0] || user?.tenDangNhap} 👋</h1>
          <p>{dayjs().format('dddd, DD/MM/YYYY')} · Tổng quan tình hình kho thiết bị</p>
        </div>
        <Space wrap className="page-header-extra">
          {can(...KHO) && <Button icon={<ImportOutlined />} onClick={() => go('phieu-nhap', { tao: 1 })}>Nhập kho</Button>}
          {can(...KHO) && <Button type="primary" icon={<ExportOutlined />} onClick={() => go('phieu-xuat', { tao: 1 })}>Xuất kho</Button>}
          {!can(...KHO) && <Button type="primary" icon={<SendOutlined />} onClick={() => go('yeu-cau', { tao: 1 })}>Gửi yêu cầu cấp phát</Button>}
          {!isMobile && <Button icon={<ScanOutlined />} onClick={() => go('tra-cuu')}>Quét mã</Button>}
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading} aria-label="Làm mới" />
        </Space>
      </div>

      {error && <Alert type="error" showIcon message="Không tải được số liệu tổng quan" description={error} style={{ marginBottom: 16 }}
        action={<Button size="small" onClick={load}>Thử lại</Button>} />}

      <Row gutter={[14, 14]} className="stagger">
        <Col xs={12} md={8} xl={4}><KpiCard loading={loading && !d} title="Tổng thiết bị" value={tong} tone="blue" icon={<DatabaseOutlined />}
          foot={`${byType.length} nhóm thiết bị`} onClick={() => go('thiet-bi')} /></Col>
        <Col xs={12} md={8} xl={4}><KpiCard loading={loading && !d} title="Tồn kho sẵn sàng" value={st.TRONG_KHO} tone="green" icon={<CheckCircleOutlined />}
          foot={`Giá trị ${fmtMoneyShort(d?.giaTriTonKho)} ₫`} onClick={() => go('thiet-bi', { trangThai: 'TRONG_KHO' })} /></Col>
        <Col xs={12} md={8} xl={4}><KpiCard loading={loading && !d} title="Đang cấp phát" value={st.DA_CAP_PHAT} tone="indigo" icon={<ExportOutlined />}
          foot={tong ? `${Math.round(((st.DA_CAP_PHAT || 0) / tong) * 100)}% tổng thiết bị` : ''} onClick={() => go('thiet-bi', { trangThai: 'DA_CAP_PHAT' })} /></Col>
        <Col xs={12} md={8} xl={4}><KpiCard loading={loading && !d} title="Hỏng / đang bảo hành" value={canXuLy} tone="red" icon={<ToolOutlined />}
          foot={`${fmtNum(st.HONG)} hỏng · ${fmtNum(st.DANG_BAO_HANH)} đang BH`} onClick={() => go('xu-ly')} /></Col>
        <Col xs={12} md={8} xl={4}><KpiCard loading={loading && !d} title="Sắp hết bảo hành" value={d?.sapHetBaoHanh} tone="amber" icon={<ClockCircleOutlined />}
          foot="Trong 30 ngày tới" onClick={() => go('bao-cao', { tab: 'bao-hanh' })} /></Col>
        <Col xs={12} md={8} xl={4}><KpiCard loading={loading && !d} title={can(...QUAN_LY) ? 'Yêu cầu chờ duyệt' : 'Yêu cầu chờ xử lý'} value={(d?.yeuCauChoDuyet || 0) + (can(...QUAN_LY) ? 0 : d?.yeuCauChoXuat || 0)} tone="teal" icon={<SendOutlined />}
          foot={`${d?.yeuCauChoXuat || 0} yêu cầu chờ xuất kho`} onClick={() => go('yeu-cau')} /></Col>
      </Row>

      {can(...KHO) && d && (d.loHangCho > 0 || d.ngoaiLeMo > 0) && (
        <div className="auto-strip fade-in" onClick={() => go('nhan-hang')} role="button" tabIndex={0}>
          <TruckOutlined />
          <span><b>{d.loHangCho}</b> lô hàng từ nhà máy / NCC đang chờ nhận - quét tem thùng để hệ thống tự nhập kho</span>
          {d.ngoaiLeMo > 0 && <Tag color="orange">{d.ngoaiLeMo} ngoại lệ cần xử lý</Tag>}
          <span className="auto-strip-go">Mở nhận hàng →</span>
        </div>
      )}

      <Row gutter={[14, 14]} style={{ marginTop: 14 }}>
        <Col xs={24} xl={16}>
          <Card className="panel" title="Biến động nhập - xuất - thu hồi" style={{ height: '100%' }}
            extra={<Segmented size="small" value={range} onChange={setRange} options={[{ label: '6 tháng', value: 6 }, { label: '12 tháng', value: 12 }]} />}>
            {!d ? <Skeleton active paragraph={{ rows: 8 }} /> : (
              <>
                <div className="chart-wrap">
                  <ResponsiveContainer>
                    <ComposedChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={2} barCategoryGap="22%">
                      <CartesianGrid vertical={false} stroke="#eef2f7" />
                      <XAxis dataKey="thang" tick={AXIS} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} interval={isMobile ? 'preserveStartEnd' : 0} tickFormatter={(v) => (isMobile ? `T${Number(v.slice(0, 2))}` : v)} />
                      <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip content={<Tip />} cursor={{ fill: 'rgba(16,96,176,0.06)' }} />
                      <Bar dataKey="nhap" name="Nhập kho" fill={SERIES[0].color} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={ANIM} animationDuration={900} />
                      <Bar dataKey="xuat" name="Xuất cấp phát" fill={SERIES[1].color} radius={[4, 4, 0, 0]} maxBarSize={22} isAnimationActive={ANIM} animationDuration={900} />
                      <Line dataKey="thuHoi" name="Thu hồi" stroke={SERIES[2].color} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: SERIES[2].color }} activeDot={{ r: 6 }} isAnimationActive={ANIM} animationDuration={1100} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <Legend items={SERIES} />
              </>
            )}
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card className="panel" title="Cơ cấu theo trạng thái" style={{ height: '100%' }}>
            {!d ? <Skeleton active paragraph={{ rows: 8 }} /> : !donut.length ? <Empty /> : (
              <>
                <div className="chart-wrap short" style={{ position: 'relative' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={donut} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={1.5} stroke="#fff" strokeWidth={2} isAnimationActive={ANIM} animationDuration={900}>
                        {donut.map((x) => <Cell key={x.key} fill={x.color} />)}
                      </Pie>
                      <Tooltip content={<Tip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-center"><div><b>{fmtNum(tong)}</b><span>thiết bị</span></div></div>
                </div>
                <div className="status-legend">
                  {STATUS_ORDER.map((k) => (
                    <div className="it" key={k} style={{ cursor: 'pointer' }} onClick={() => go('thiet-bi', { trangThai: k })}>
                      <i style={{ background: DEVICE_STATUS[k].hex }} /><span>{DEVICE_STATUS[k].label}</span>
                      <b>{fmtNum(st[k])}</b><span className="pct">{tong ? `${(((st[k] || 0) / tong) * 100).toFixed(1)}%` : '—'}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[14, 14]} style={{ marginTop: 14 }}>
        <Col xs={24} lg={12}>
          <Card className="panel" title="Tồn kho so với định mức tối thiểu" style={{ height: '100%' }}
            extra={<span className="muted"><i style={{ display: 'inline-block', width: 2, height: 10, background: '#1e293b', marginRight: 6 }} />định mức</span>}>
            {!d ? <Skeleton active paragraph={{ rows: 8 }} /> : (
              <div>
                {stockModels.slice(0, 10).map((m) => {
                  const max = Math.max(...stockModels.map((x) => Math.max(x.tonKho, x.tonToiThieu)), 1);
                  const below = m.tonToiThieu > 0 && m.tonKho < m.tonToiThieu;
                  const near = !below && m.tonToiThieu > 0 && m.tonKho < m.tonToiThieu * 1.3;
                  return (
                    <div className="stock-row" key={m.modelId} title={`${m.tenModel}: tồn ${m.tonKho}, định mức ${m.tonToiThieu}`}>
                      <div>
                        <div className="nm">{m.tenModel}</div>
                        <div className="stock-bar">
                          <div className="fill" style={{ width: `${(m.tonKho / max) * 100}%`, background: below ? '#dc2626' : near ? '#d97706' : '#16a34a' }} />
                          {m.tonToiThieu > 0 && <div className="min" style={{ left: `${(m.tonToiThieu / max) * 100}%` }} />}
                        </div>
                      </div>
                      <div className="val">
                        <b>{fmtNum(m.tonKho)}</b>
                        {below && <div><Tag color="red" style={{ marginInlineEnd: 0, fontSize: 11 }}>Thiếu</Tag></div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card className="panel" title="Thiết bị theo nhóm và trạng thái" style={{ height: '100%' }}>
            {!d ? <Skeleton active paragraph={{ rows: 8 }} /> : (
              <>
                <div className="chart-wrap tall">
                  <ResponsiveContainer>
                    <BarChart data={byType} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }} barCategoryGap="28%">
                      <CartesianGrid horizontal={false} stroke="#eef2f7" />
                      <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
                      <YAxis type="category" dataKey="loai" tick={{ ...AXIS, fill: '#334155' }} tickLine={false} axisLine={false} width={isMobile ? 82 : 100} />
                      <Tooltip content={<Tip />} cursor={{ fill: 'rgba(16,96,176,0.05)' }} />
                      {STATUS_ORDER.map((k, i) => (
                        <Bar key={k} dataKey={k} name={DEVICE_STATUS[k].label} stackId="a" fill={DEVICE_STATUS[k].hex} stroke="#fff" strokeWidth={1}
                          radius={i === STATUS_ORDER.length - 1 ? [0, 4, 4, 0] : 0} isAnimationActive={ANIM} animationDuration={900} />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <Legend items={STATUS_ORDER.map((k) => ({ key: k, label: DEVICE_STATUS[k].label, color: DEVICE_STATUS[k].hex }))} />
              </>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[14, 14]} style={{ marginTop: 14 }}>
        <Col xs={24} lg={8}>
          <Card className="panel" title={<Space><AlertOutlined style={{ color: '#dc2626' }} />Việc cần xử lý</Space>} style={{ height: '100%' }}>
            {!d ? <Skeleton active /> : !alerts.length ? <Empty description="Không có việc tồn đọng 🎉" /> : (
              <div className="feed">
                {alerts.map((a, i) => (
                  <div key={i} className="feed-item row-clickable" onClick={() => go(a.to)}>
                    <div className="feed-ico" style={{ background: { error: '#fdecec', warning: '#fff4e0', info: '#e6f0fb' }[a.level], color: { error: '#dc2626', warning: '#d97706', info: '#1060b0' }[a.level] }}>{a.icon}</div>
                    <div className="tt" style={{ alignSelf: 'center' }}>{a.text}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card className="panel" title="Đơn vị đang sử dụng nhiều nhất" style={{ height: '100%' }}>
            {!d ? <Skeleton active /> : !donVi.length ? <Empty /> : (
              <div className="chart-wrap short">
                <ResponsiveContainer>
                  <BarChart data={donVi} layout="vertical" margin={{ top: 0, right: 30, left: 4, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="donVi" tick={{ fontSize: 11.5, fill: '#334155' }} tickLine={false} axisLine={false} width={isMobile ? 130 : 160} />
                    <Tooltip content={<Tip />} cursor={{ fill: 'rgba(16,96,176,0.05)' }} />
                    <Bar dataKey="soLuong" name="Đang sử dụng" fill="#257de0" radius={[0, 4, 4, 0]} maxBarSize={16}
                      label={{ position: 'right', fontSize: 12, fill: '#334155' }} isAnimationActive={ANIM} animationDuration={900} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card className="panel" title="Hoạt động gần đây" style={{ height: '100%' }}
            extra={<Button type="link" size="small" onClick={() => go('lich-su')}>Xem tất cả</Button>}>
            {!d ? <Skeleton active /> : (
              <div className="feed">
                {(d.hoatDongGanDay || []).slice(0, 6).map((h) => (
                  <div className="feed-item" key={h.id}>
                    <div className="feed-ico">{TX_ICON[h.loaiGiaoDich] || <DatabaseOutlined />}</div>
                    <div>
                      <div className="tt"><TxTag value={h.loaiGiaoDich} /> <Mono>{h.serialNumber}</Mono></div>
                      <div className="mt">{h.maPhieu ? `${h.maPhieu} · ` : ''}{(h.nguoiThucHien || '').replace(/\s*\(.*\)$/, '')} · {fromNow(h.thoiGian)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </Col>
      </Row>
      {d && (
        <div className="muted" style={{ marginTop: 10, textAlign: 'right' }}>
          Giá trị thiết bị đang cấp phát: {fmtMoney(d.giaTriDangSuDung)} · Cập nhật {dayjs().format('HH:mm')}
        </div>
      )}
    </div>
  );
}
