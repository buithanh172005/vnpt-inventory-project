import { useState } from 'react';
import { Button, Card, Col, Empty, List, Row, Typography } from 'antd';
import { CameraOutlined, HistoryOutlined, ScanOutlined } from '@ant-design/icons';
import { PageHeader } from '../components/common';
import { CameraScanner, ScanInput } from '../components/Scanner';
import DeviceDrawer from '../components/DeviceDrawer';
import { fromNow } from '../utils/format';

const KEY = 'vnpt_recent_lookup';

export default function TraCuu() {
  const [serial, setSerial] = useState(null);
  const [cam, setCam] = useState(false);
  const [recent, setRecent] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  });

  const lookup = (s) => {
    setSerial(s);
    const next = [{ s, t: Date.now() }, ...recent.filter((x) => x.s !== s)].slice(0, 10);
    setRecent(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* bo qua */ }
  };

  return (
    <div>
      <PageHeader icon={<ScanOutlined />} title="Tra cứu nhanh" subtitle="Quét tem QR / mã vạch Serial để xem ngay thông tin, người đang giữ, hạn bảo hành và toàn bộ vòng đời thiết bị" />
      <Row gutter={[14, 14]}>
        <Col xs={24} lg={14}>
          <Card className="panel scan-big">
            <div style={{ textAlign: 'center', padding: '12px 0 20px' }}>
              <Button type="primary" size="large" shape="round" icon={<CameraOutlined />} onClick={() => setCam(true)} style={{ height: 56, padding: '0 32px', fontSize: 16 }}>
                Mở camera quét mã
              </Button>
              <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>Hoặc dùng máy quét mã vạch / nhập Serial bên dưới</Typography.Paragraph>
            </div>
            <ScanInput onScan={lookup} placeholder="Serial thiết bị" />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card className="panel" title={<><HistoryOutlined /> Tra cứu gần đây</>}>
            {!recent.length ? <Empty description="Chưa tra cứu thiết bị nào" /> : (
              <List size="small" dataSource={recent} renderItem={(x) => (
                <List.Item className="row-clickable" onClick={() => setSerial(x.s)} extra={<span className="muted">{fromNow(x.t)}</span>}>
                  <span className="mono">{x.s}</span>
                </List.Item>
              )} />
            )}
          </Card>
        </Col>
      </Row>
      <CameraScanner open={cam} onClose={() => setCam(false)} continuous={false} onResult={lookup} />
      <DeviceDrawer serial={serial} open={!!serial} onClose={() => setSerial(null)} />
    </div>
  );
}
