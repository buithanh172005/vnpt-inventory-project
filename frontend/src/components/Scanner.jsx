import { useEffect, useId, useRef, useState } from 'react';
import { Button, Input, Modal, Space, Typography } from 'antd';
import { CameraOutlined, ScanOutlined } from '@ant-design/icons';
import { normSerial } from '../utils/format';

function stopScanner(s) {
  try {
    if (s.isScanning) {
      s.stop().catch(() => {}).finally(() => { try { s.clear(); } catch { /* bo qua */ } });
    } else {
      s.clear();
    }
  } catch { /* bo qua */ }
}

/**
 * Hop quet camera (QR + ma vach CODE128/EAN). Dung duoc tren dien thoai (can HTTPS) va may tinh co webcam.
 * continuous: quet lien tuc nhieu thiet bi; moi ma chi nhan 1 lan trong 2 giay.
 */
export function CameraScanner({ open, onClose, onResult, continuous = true, title = 'Quét mã thiết bị' }) {
  const boxId = `scan-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const scannerRef = useRef(null);
  const lastRef = useRef({ code: '', t: 0 });
  const [error, setError] = useState('');
  const [last, setLast] = useState('');
  const cbRef = useRef(onResult);
  const closeRef = useRef(onClose);
  useEffect(() => {
    cbRef.current = onResult;
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setError('');
    setLast('');
    (async () => {
      try {
        const mod = await import('html5-qrcode');
        // Hop thoai co hieu ung mo ra: doi khung video duoc gan vao trang (toi da 3 giay) roi moi bat camera
        const t0 = Date.now();
        while (!cancelled && !document.getElementById(boxId)) {
          if (Date.now() - t0 > 3000) throw new Error('Không khởi tạo được khung camera, vui lòng đóng và mở lại');
          await new Promise((r) => setTimeout(r, 50));
        }
        if (cancelled) return;
        const { Html5Qrcode, Html5QrcodeSupportedFormats: F } = mod;
        const scanner = new Html5Qrcode(boxId, {
          formatsToSupport: [F.QR_CODE, F.CODE_128, F.CODE_39, F.EAN_13, F.DATA_MATRIX],
          verbose: false,
        });
        scannerRef.current = scanner;
        if (cancelled) return;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 12, qrbox: (w, h) => ({ width: Math.min(w, 320) * 0.9, height: Math.min(h, 220) * 0.8 }) },
          (text) => {
            const code = normSerial(text);
            const now = Date.now();
            if (code === lastRef.current.code && now - lastRef.current.t < 2000) return;
            lastRef.current = { code, t: now };
            setLast(code);
            cbRef.current?.(code);
            if (!continuous) closeRef.current?.();
          },
          () => {},
        );
        // Hop thoai bi dong trong luc camera dang khoi dong -> tat camera ngay
        if (cancelled) stopScanner(scanner);
      } catch (e) {
        const msg = String(e?.message || e || '');
        if (!window.isSecureContext) {
          setError('Trình duyệt chỉ cho phép mở camera trên kết nối HTTPS. Hãy truy cập bằng địa chỉ https:// (bản đã deploy) hoặc dùng máy quét / nhập tay.');
        } else if (/Permission|NotAllowed/i.test(msg)) {
          setError('Bạn chưa cấp quyền camera. Vào cài đặt trình duyệt → Quyền trang web → Camera → Cho phép, rồi thử lại.');
        } else if (/NotFound|Requested device not found/i.test(msg)) {
          setError('Không tìm thấy camera trên thiết bị này. Có thể dùng máy quét mã vạch hoặc nhập Serial bằng tay.');
        } else {
          setError(`Không mở được camera: ${msg || 'lỗi không xác định'}`);
        }
      }
    })();
    return () => {
      cancelled = true;
      const s = scannerRef.current;
      scannerRef.current = null;
      if (s) stopScanner(s);
    };
  }, [open, continuous, boxId]);

  return (
    <Modal open={open} onCancel={onClose} footer={null} title={<Space><CameraOutlined />{title}</Space>}
      destroyOnHidden centered width={460} className="scanner-modal">
      {error && <div className="scanner-error">{error}</div>}
      <div id={boxId} className="scanner-box" style={error ? { display: 'none' } : undefined} />
      {!error && (
        <>
          <div className="scanner-hint">
            Đưa mã QR hoặc mã vạch Serial vào khung. {continuous ? 'Có thể quét liên tục nhiều thiết bị.' : ''}
          </div>
          {last && <div className="scanner-last">Vừa quét: <b className="mono">{last}</b></div>}
        </>
      )}
      <Button block onClick={onClose} style={{ marginTop: 12 }}>Xong</Button>
    </Modal>
  );
}

/**
 * O nhap ma: dung duoc voi may quet ma vach USB / Bluetooth (go ky tu + Enter), go tay, dan nhieu dong,
 * hoac bam nut camera de quet bang dien thoai.
 */
export function ScanInput({ onScan, placeholder = 'Quét hoặc nhập Serial rồi Enter', autoFocus = true, size = 'large',
  disabled, continuous = true, allowPaste = true }) {
  const [value, setValue] = useState('');
  const [cam, setCam] = useState(false);
  const ref = useRef(null);
  const submit = () => {
    const parts = value.split(/[\s,;]+/).map(normSerial).filter(Boolean);
    if (!parts.length) return;
    parts.forEach((p) => onScan(p));
    setValue('');
    ref.current?.focus();
  };
  return (
    <>
      <Space.Compact style={{ width: '100%' }} size={size}>
        <Input
          ref={ref}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onPressEnter={submit}
          onPaste={allowPaste ? (e) => {
            const text = e.clipboardData.getData('text');
            if (/[\n,;\t]/.test(text.trim())) {
              e.preventDefault();
              text.split(/[\s,;]+/).map(normSerial).filter(Boolean).forEach((p) => onScan(p));
            }
          } : undefined}
          placeholder={placeholder}
          prefix={<ScanOutlined style={{ color: '#1060b0' }} />}
          autoFocus={autoFocus}
          disabled={disabled}
          className="scan-input"
          allowClear
        />
        <Button type="primary" onClick={submit} disabled={disabled}>Thêm</Button>
        <Button icon={<CameraOutlined />} onClick={() => setCam(true)} disabled={disabled} title="Quét bằng camera" />
      </Space.Compact>
      <Typography.Text type="secondary" className="scan-help">
        Hỗ trợ máy quét mã vạch, camera điện thoại, hoặc dán nhiều Serial cùng lúc (mỗi dòng một Serial).
      </Typography.Text>
      <CameraScanner open={cam} onClose={() => setCam(false)} onResult={onScan} continuous={continuous} />
    </>
  );
}
