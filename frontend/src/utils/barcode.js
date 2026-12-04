/**
 * Bo doc ma vach / QR dung cho kho:
 *  1. Uu tien BarcodeDetector cua he dieu hanh (Android Chrome, Safari moi) - nhanh, doc duoc nhieu ma cung luc.
 *  2. Neu trinh duyet khong ho tro -> ZXing, giai ma o DO PHAN GIAI GOC cua camera (khong thu nho),
 *     chia khung hinh thanh nhieu dai ngang de doc duoc tem co nhieu ma (S/N, MAC, GPON SN...).
 */
import {
  BarcodeFormat, BinaryBitmap, DecodeHintType, HTMLCanvasElementLuminanceSource, HybridBinarizer, MultiFormatReader,
} from '@zxing/library';

const ZX_FORMATS = [
  BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.CODE_93, BarcodeFormat.EAN_13, BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.ITF, BarcodeFormat.CODABAR,
  BarcodeFormat.QR_CODE, BarcodeFormat.DATA_MATRIX, BarcodeFormat.PDF_417,
];
const NATIVE_FORMATS = ['code_128', 'code_39', 'code_93', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf', 'codabar',
  'qr_code', 'data_matrix', 'pdf417'];

/** Bo tien to thuong gap tren tem: "S/N:", "SN:", "Serial:", ... */
export function cleanCode(raw) {
  return String(raw || '')
    .replace(/^\s*(S\/N|SN|SERIAL(\s*NO)?|GPON\s*SN)\s*[:#.-]?\s*/i, '')
    .replace(/\s+/g, '')
    .toUpperCase();
}

/** Ma MAC (12 so hex, co hoac khong dau phan cach, co the kem chu MAC) - khong phai Serial. */
export function isMac(raw) {
  const s = String(raw || '').toUpperCase().replace(/^\s*MAC\s*[:#]?\s*/, '');
  return /^[0-9A-F]{2}([:.-]?[0-9A-F]{2}){5}$/.test(s.trim()) || /^MAC/i.test(String(raw || '').trim());
}

/** Chon ma phu hop nhat lam Serial tu danh sach ma doc duoc tren cung mot tem. */
export function pickSerial(codes) {
  const list = [...new Set(codes.filter(Boolean))];
  const good = list.filter((c) => !isMac(c));
  return cleanCode(good[0] || list[0] || '');
}

let nativeDetector;
async function getNative() {
  if (nativeDetector !== undefined) return nativeDetector;
  nativeDetector = null;
  try {
    if ('BarcodeDetector' in window) {
      const supported = await window.BarcodeDetector.getSupportedFormats();
      const formats = NATIVE_FORMATS.filter((f) => supported.includes(f));
      if (formats.length) nativeDetector = new window.BarcodeDetector({ formats });
    }
  } catch {
    nativeDetector = null;
  }
  return nativeDetector;
}

let zxReader;
function zx() {
  if (!zxReader) {
    zxReader = new MultiFormatReader();
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, ZX_FORMATS);
    hints.set(DecodeHintType.TRY_HARDER, true);
    zxReader.setHints(hints);
  }
  return zxReader;
}

function zxDecode(canvas) {
  try {
    const bmp = new BinaryBitmap(new HybridBinarizer(new HTMLCanvasElementLuminanceSource(canvas)));
    return zx().decodeWithState(bmp).getText();
  } catch {
    return null;
  } finally {
    zx().reset();
  }
}

/*
 * Cac cach cat / phong hinh truoc khi giai ma bang ZXing (do thu nghiem thuc te):
 *  - wide: vung giua, thu nho toi da ~1000px -> hop ma QR / ma lon, nhanh.
 *  - fine: dai ngang giua khung, PHONG TO ~2 lan -> bat buoc voi ma vach 1 chieu vach manh (tem ONT, module quang).
 */
const PASSES = {
  wide: { region: { x: 0.04, y: 0.2, w: 0.92, h: 0.6 }, scale: (sw) => Math.min(1, 1000 / sw) },
  fine: { region: { x: 0.18, y: 0.32, w: 0.64, h: 0.36 }, scale: (sw) => Math.min(2.2, 2600 / sw) },
  full: { region: { x: 0, y: 0, w: 1, h: 1 }, scale: (sw) => Math.min(1, 2400 / sw) },
};

function draw(source, srcW, srcH, pass, canvas) {
  const { region } = PASSES[pass];
  const sx = Math.round(srcW * region.x);
  const sy = Math.round(srcH * region.y);
  const sw = Math.round(srcW * region.w);
  const sh = Math.round(srcH * region.h);
  const k = PASSES[pass].scale(sw);
  canvas.width = Math.round(sw * k);
  canvas.height = Math.round(sh * k);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Doc them tung dai ngang (tem nhieu ma xep chong) khi lan doc dau chi ra ma MAC hoac khong ra gi. */
function zxBands(c, out) {
  const band = document.createElement('canvas');
  const bh = Math.round(c.height / 2.2);
  band.width = c.width;
  band.height = bh;
  const bctx = band.getContext('2d', { willReadFrequently: true });
  for (let i = 0; i < 3; i++) {
    const y = Math.round(((c.height - bh) * i) / 2);
    bctx.clearRect(0, 0, band.width, bh);
    bctx.drawImage(c, 0, y, c.width, bh, 0, 0, c.width, bh);
    const r = zxDecode(band);
    if (r && !out.includes(r)) out.push(r);
    if (r && !isMac(r)) return;
  }
}

/**
 * Giai ma mot nguon hinh (video hoac anh). passes: danh sach cach doc (xem PASSES).
 * Tra ve danh sach chuoi ma doc duoc (co the nhieu ma tren cung mot tem).
 */
export async function decodeSource(source, srcW, srcH, passes = ['wide', 'fine'], canvas) {
  const native = await getNative();
  if (native) {
    try {
      const found = await native.detect(source);
      if (found.length) return found.map((b) => b.rawValue);
    } catch { /* chuyen sang ZXing */ }
  }
  const c = canvas || document.createElement('canvas');
  const out = [];
  for (const pass of passes) {
    draw(source, srcW, srcH, pass, c);
    const r = zxDecode(c);
    if (r && !out.includes(r)) out.push(r);
    if (r && !isMac(r)) return out;
    if (pass !== 'wide') zxBands(c, out);
    if (out.some((x) => !isMac(x))) return out;
  }
  return out;
}

/** Doc ma tu file anh chup (khi camera kho lay net). */
export async function decodeImageFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Không đọc được ảnh'));
      i.src = url;
    });
    return await decodeSource(img, img.naturalWidth, img.naturalHeight, ['full', 'wide', 'fine']);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function hasNativeDetector() {
  return !!(await getNative());
}
