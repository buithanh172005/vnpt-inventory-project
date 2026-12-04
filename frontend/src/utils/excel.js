import dayjs from 'dayjs';
import { ORG_NAME } from './format';

/* Thu vien Excel chi tai khi can (giam dung luong trang). */
const load = async () => (await import('exceljs')).default;

function download(buffer, filename) {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const BORDER = { top: { style: 'thin', color: { argb: 'FFBFC9D6' } }, left: { style: 'thin', color: { argb: 'FFBFC9D6' } },
  bottom: { style: 'thin', color: { argb: 'FFBFC9D6' } }, right: { style: 'thin', color: { argb: 'FFBFC9D6' } } };

/**
 * Xuat bang ra Excel co tieu de, dong tieu de cot, dinh dang so / ngay.
 * columns: [{ title, key, width, type: 'text'|'number'|'money'|'date', render?(row) }]
 */
export async function exportExcel({ filename, sheet = 'Dữ liệu', title, subtitle, columns, rows, totals }) {
  const ExcelJS = await load();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'VNPT Inventory';
  const ws = wb.addWorksheet(sheet, { views: [{ state: 'frozen', ySplit: 4 }] });
  const n = columns.length;
  ws.mergeCells(1, 1, 1, n);
  ws.getCell(1, 1).value = ORG_NAME;
  ws.getCell(1, 1).font = { bold: true, color: { argb: 'FF1060B0' } };
  ws.mergeCells(2, 1, 2, n);
  ws.getCell(2, 1).value = title;
  ws.getCell(2, 1).font = { bold: true, size: 14 };
  ws.getCell(2, 1).alignment = { horizontal: 'center' };
  ws.mergeCells(3, 1, 3, n);
  ws.getCell(3, 1).value = subtitle || `Xuất lúc ${dayjs().format('DD/MM/YYYY HH:mm')}`;
  ws.getCell(3, 1).font = { italic: true, color: { argb: 'FF64748B' } };
  ws.getCell(3, 1).alignment = { horizontal: 'center' };
  const head = ws.getRow(4);
  columns.forEach((c, i) => {
    const cell = head.getCell(i + 1);
    cell.value = c.title;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1060B0' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = BORDER;
    ws.getColumn(i + 1).width = c.width || 16;
  });
  head.height = 30;
  rows.forEach((r, idx) => {
    const row = ws.addRow(columns.map((c) => {
      const v = c.render ? c.render(r, idx) : r[c.key];
      if (c.type === 'date') return v ? dayjs(v).toDate() : null;
      if (c.type === 'number' || c.type === 'money') return v == null || v === '' ? null : Number(v);
      return v ?? '';
    }));
    columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      cell.border = BORDER;
      if (c.type === 'date') cell.numFmt = 'dd/mm/yyyy';
      if (c.type === 'money') cell.numFmt = '#,##0';
      if (c.type === 'number') cell.numFmt = '#,##0';
    });
    if (idx % 2 === 1) row.eachCell((cell) => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F8FC' } }; });
  });
  if (totals) {
    const row = ws.addRow(columns.map((c) => totals[c.key] ?? ''));
    row.font = { bold: true };
    columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      cell.border = BORDER;
      if (c.type === 'money' || c.type === 'number') cell.numFmt = '#,##0';
    });
  }
  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: n } };
  download(await wb.xlsx.writeBuffer(), filename);
}

/** File mau nhap kho: sheet "Nhap kho" + sheet "Danh muc model" de tra cuu ma. */
export async function downloadImportTemplate(models) {
  const ExcelJS = await load();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Nhap kho');
  const cols = [
    { header: 'STT', key: 'stt', width: 6 },
    { header: 'Mã model (*)', key: 'model', width: 18 },
    { header: 'Serial Number (*)', key: 'serial', width: 24 },
    { header: 'Vị trí kho', key: 'viTri', width: 14 },
    { header: 'Đơn giá (VNĐ)', key: 'gia', width: 16 },
    { header: 'Hạn bảo hành (dd/mm/yyyy)', key: 'han', width: 22 },
    { header: 'Ghi chú', key: 'ghiChu', width: 24 },
  ];
  ws.columns = cols;
  ws.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1060B0' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
  ws.getRow(1).height = 30;
  const m = models[0];
  if (m) {
    ws.addRow({ stt: 1, model: m.maModel, serial: 'VD-SERIAL-0001', viTri: 'Kệ A1', gia: Number(m.donGia || 0), han: '', ghiChu: 'Dòng ví dụ - xóa trước khi nhập' });
  }
  ws.getColumn('serial').numFmt = '@';
  const ref = wb.addWorksheet('Danh muc model');
  ref.columns = [
    { header: 'Mã model', key: 'ma', width: 18 }, { header: 'Tên model', key: 'ten', width: 36 },
    { header: 'Loại', key: 'loai', width: 16 }, { header: 'Hãng', key: 'hang', width: 18 },
    { header: 'Bảo hành (tháng)', key: 'bh', width: 16 }, { header: 'Đơn giá tham khảo', key: 'gia', width: 18 },
  ];
  ref.getRow(1).font = { bold: true };
  models.forEach((x) => ref.addRow({ ma: x.maModel, ten: x.tenModel, loai: x.loaiThietBi, hang: x.hangSanXuat, bh: x.soThangBaoHanh, gia: Number(x.donGia || 0) }));
  download(await wb.xlsx.writeBuffer(), 'Mau_nhap_kho_VNPT.xlsx');
}

const cellText = (v) => {
  if (v == null) return '';
  if (typeof v === 'object') {
    if (v instanceof Date) return v;
    if (v.text) return String(v.text);
    if (v.richText) return v.richText.map((t) => t.text).join('');
    if (v.result != null) return v.result;
  }
  return v;
};

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

/**
 * Doc file Excel cua nha cung cap. Tu nhan dien cot theo tieu de (Serial / Model / Vi tri / Gia / Han BH).
 * Tra ve [{ dong, maModel, serialNumber, viTriKho, giaNhap, hanBaoHanh, ghiChu }]
 */
export async function readImportFile(file) {
  const ExcelJS = await load();
  const wb = new ExcelJS.Workbook();
  const buf = await file.arrayBuffer();
  if (/\.csv$/i.test(file.name)) {
    const text = new TextDecoder('utf-8').decode(buf);
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    const ws = wb.addWorksheet('csv');
    lines.forEach((l) => ws.addRow(l.split(/[,;\t]/).map((x) => x.replace(/^"|"$/g, ''))));
  } else {
    await wb.xlsx.load(buf);
  }
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('File không có dữ liệu');
  let headerRow = 0;
  const map = {};
  for (let r = 1; r <= Math.min(10, ws.rowCount); r++) {
    const row = ws.getRow(r);
    row.eachCell((cell, c) => {
      const h = norm(cellText(cell.value));
      if (/serial|s\/n|so seri/.test(h)) { map.serial = c; headerRow = r; }
      else if (/model|ma tb|ma hang|ma san pham/.test(h)) map.model = c;
      else if (/vi tri|ke/.test(h)) map.viTri = c;
      else if (/gia/.test(h)) map.gia = c;
      else if (/bao hanh|han bh|warranty/.test(h)) map.han = c;
      else if (/ghi chu|note/.test(h)) map.ghiChu = c;
    });
    if (headerRow) break;
  }
  if (!headerRow) {
    // Khong co tieu de: coi cot dau tien la Serial
    map.serial = 1;
  }
  const out = [];
  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const get = (k) => (map[k] ? cellText(row.getCell(map[k]).value) : '');
    const serial = String(get('serial') || '').replace(/\s+/g, '').toUpperCase();
    if (!serial || serial.startsWith('VD-SERIAL')) continue;
    let han = get('han');
    if (han && !(han instanceof Date)) {
      const d = dayjs(String(han), ['DD/MM/YYYY', 'D/M/YYYY', 'YYYY-MM-DD'], true);
      han = d.isValid() ? d.toDate() : null;
    }
    const gia = get('gia');
    out.push({
      dong: r,
      maModel: String(get('model') || '').trim().toUpperCase(),
      serialNumber: serial,
      viTriKho: String(get('viTri') || '').trim() || null,
      giaNhap: gia === '' || gia == null || Number.isNaN(Number(gia)) ? null : Number(gia),
      hanBaoHanh: han ? dayjs(han).format('YYYY-MM-DD') : null,
      ghiChu: String(get('ghiChu') || '').trim() || null,
    });
  }
  return out;
}
