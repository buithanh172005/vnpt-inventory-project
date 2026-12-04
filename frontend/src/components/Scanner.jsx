import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Input, Modal, Space, Typography } from 'antd';
import { BulbOutlined, CameraOutlined, PictureOutlined, ScanOutlined } from '@ant-design/icons';
import { decodeImageFile, decodeSource, pickSerial } from '../utils/barcode';
import { normSerial } from '../utils/format';

/**
 * Hop quet camera: ma vach 1 chieu (Code128, Code39, EAN, UPC, ITF...) va ma 2 chieu (QR, DataMatrix, PDF417).
 * Giai ma o do phan giai goc cua camera, ho tro tem nhieu ma (tu bo qua MAC), den flash va doc tu anh chup.
 * continuous: quet lien tuc nhieu thiet bi; moi ma chi nhan 1 lan trong 2,5 giay.
 */
export function CameraScanner({ open, onClose, onResult, continuous = true, title = 'Quét mã thiết bị' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const photoRef = useRef(null);
  const lastRef = useRef({ code: '', t: 0 });
  const [error, setError] = useState('');
  const [last, setLast] = useState('');
  const [torch, setTorch] = useState(null); // null = khong ho tro
  const [busy, setBusy] = useState(false);
  const cbRef = useRef(onResult);
  const closeRef = useRef(onClose);
  useEffect(() => {
    cbRef.current = onResult;
    closeRef.current = onClose;
  });

  const emit = useCallback((codes) => {
    const code = pickSerial(codes);
    if (!code) return false;
    const now = Date.now();
    if (code === lastRef.current.code && now - lastRef.current.t < 2500) return true;
    lastRef.current = { code, t: now };
    setLast(code);
    cbRef.current?.(code);
    if (!continuous) closeRef.current?.();
    return true;
  }, [continuous]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    let timer;
    setError('');
    setLast('');
    setTorch(null);
    const canvas = document.createElement('canvas');
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(window.isSecureContext ? 'NotFound' : 'Insecure');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (cancelled) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        try {
          const caps = track.getCapabilities?.() || {};
          if (caps.focusMode?.includes('continuous')) await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
          if (caps.torch) setTorch(false);
        } catch { /* camera khong ho tro tuy chinh */ }
        const t0 = Date.now();
        while (!cancelled && !videoRef.current) {
          if (Date.now() - t0 > 3000) throw new Error('Không khởi tạo được khung camera, vui lòng đóng và mở lại');
          await new Promise((r) => setTimeout(r, 50));
        }
        if (cancelled) return;
        const v = videoRef.current;
        v.srcObject = stream;
        await v.play().catch(() => {});
        let n = 0;
        const tick = async () => {
          if (cancelled) return;
          if (v.readyState >= 2 && v.videoWidth) {
            // Xen ke 2 cach doc moi khung hinh: "wide" (QR, ma lon) va "fine" (ma vach manh, phong to) de may yeu khong bi nang
            const codes = await decodeSource(v, v.videoWidth, v.videoHeight, [n++ % 2 ? 'fine' : 'wide'], canvas);
            if (codes.length) emit(codes);
          }
          if (!cancelled) timer = setTimeout(tick, 80);
        };
        tick();
      } catch (e) {
        const msg = String(e?.name || '') + ' ' + String(e?.message || e || '');
        if (!window.isSecureContext || /Insecure/.test(msg)) {
          setError('Trình duyệt chỉ cho phép mở camera trên kết nối HTTPS. Hãy truy cập bằng địa chỉ https:// hoặc dùng máy quét / nhập tay.');
        } else if (/NotAllowed|Permission/i.test(msg)) {
          setError('Bạn chưa cấp quyền camera. Vào cài đặt trình duyệt → Quyền trang web → Camera → Cho phép, rồi mở lại.');
        } else if (/NotFound|Overconstrained|DevicesNotFound/i.test(msg)) {
          setError('Không tìm thấy camera trên thiết bị này. Có thể dùng "Chọn ảnh có mã", máy quét mã vạch hoặc nhập Serial.');
        } else if (/NotReadable|TrackStart/i.test(msg)) {
          setError('Camera đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng đó (Zalo, camera...) rồi thử lại.');
        } else {
          setError(`Không mở được camera: ${e?.message || 'lỗi không xác định'}`);
        }
      }
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      const v = videoRef.current;
      if (v) v.srcObject = null;
    };
  }, [open, emit]);

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch }] });
      setTorch(!torch);
    } catch { setTorch(null); }
  };

  const fromPhoto = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const codes = await decodeImageFile(file);
      if (!codes.length || !emit(codes)) {
        setLast('');
        setError('');
        Modal.warning({ title: 'Không đọc được mã trong ảnh', content: 'Chụp gần hơn, đủ sáng, mã vạch nằm ngang và không bị lóa rồi thử lại.' });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} title={<Space><CameraOutlined />{title}</Space>}
      destroyOnHidden centered width={480} className="scanner-modal">
      {error ? (
        <div className="scanner-error">{error}</div>
      ) : (
        <div className="scanner-view">
          <video ref={videoRef} playsInline muted autoPlay />
          <div className="scanner-frame"><span /></div>
          {torch !== null && (
            <Button className="scanner-torch" shape="circle" type={torch ? 'primary' : 'default'} icon={<BulbOutlined />} onClick={toggleTorch} title="Đèn flash" />
          )}
        </div>
      )}
      <div className="scanner-hint">
        Đưa mã vạch (Serial) hoặc mã QR vào giữa khung, giữ cách 10-20 cm cho rõ nét.
        Tem có nhiều mã: hệ thống tự bỏ qua mã MAC.{continuous ? ' Có thể quét liên tục nhiều thiết bị.' : ''}
      </div>
      {last && <div className="scanner-last">Vừa quét: <b className="mono">{last}</b></div>}
      <Space.Compact block style={{ marginTop: 12 }}>
        <Button block icon={<PictureOutlined />} loading={busy} onClick={() => photoRef.current?.click()}>Chọn ảnh có mã</Button>
        <Button block type="primary" onClick={onClose}>Xong</Button>
      </Space.Compact>
      <input ref={photoRef} type="file" accept="image/*" capture="environment" hidden
        onChange={(e) => { fromPhoto(e.target.files?.[0]); e.target.value = ''; }} />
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
