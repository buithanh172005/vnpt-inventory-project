import { ORG_NAME, ORG_SUB, fmtDate, fmtMoney } from './format';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function openPrint(title, body, extraCss = '') {
  const w = window.open('', '_blank', 'width=1000,height=800');
  if (!w) {
    alert('Trình duyệt đang chặn cửa sổ in. Vui lòng cho phép cửa sổ bật lên (pop-up) cho trang này.');
    return;
  }
  w.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Times New Roman", serif; font-size: 13px; color: #000; margin: 0; }
  .hdr { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .org { display: flex; gap: 10px; align-items: center; }
  .org img { width: 46px; height: 46px; object-fit: contain; }
  .org b { display: block; font-size: 13px; }
  .form-no { text-align: center; font-size: 12px; }
  h1 { text-align: center; font-size: 20px; margin: 18px 0 2px; letter-spacing: .5px; }
  .sub { text-align: center; margin-bottom: 14px; font-style: italic; }
  .info { margin: 0 0 10px; line-height: 1.7; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #000; padding: 4px 6px; vertical-align: top; }
  th { background: #f0f0f0; font-weight: bold; text-align: center; }
  td.c { text-align: center; } td.r { text-align: right; }
  .mono { font-family: "Courier New", monospace; }
  .total td { font-weight: bold; }
  .sign { display: grid; grid-template-columns: repeat(var(--n), 1fr); text-align: center; margin-top: 26px; }
  .sign b { display: block; } .sign i { font-size: 12px; }
  .sign .space { height: 70px; }
  .note { margin-top: 10px; font-size: 12px; }
  @media print { .no-print { display: none; } }
  .no-print { position: fixed; top: 10px; right: 10px; }
  .no-print button { padding: 8px 16px; font-size: 14px; background: #1060b0; color: #fff; border: 0; border-radius: 6px; cursor: pointer; }
  ${extraCss}
</style></head><body>
<div class="no-print"><button onclick="window.print()">In / Lưu PDF</button></div>
${body}
<script>window.onload = () => setTimeout(() => window.print(), 400);</script>
</body></html>`);
  w.document.close();
}

const logoUrl = () => `${window.location.origin}/logo-vnpt.png`;

function header(formNo) {
  return `<div class="hdr">
    <div class="org"><img src="${logoUrl()}" alt=""><div><b>${esc(ORG_NAME)}</b>${esc(ORG_SUB)}</div></div>
    <div class="form-no"><b>${esc(formNo)}</b><br>(Ban hành theo Thông tư số 200/2014/TT-BTC<br>ngày 22/12/2014 của Bộ Tài chính)</div>
  </div>`;
}

function signs(list) {
  return `<div class="sign" style="--n:${list.length}">${list.map((s) => `<div><b>${esc(s)}</b><i>(Ký, họ tên)</i><div class="space"></div></div>`).join('')}</div>`;
}

const deviceTable = (rows, extraCol) => `<table>
  <thead><tr><th style="width:36px">STT</th><th>Tên thiết bị / Model</th><th>Mã thiết bị</th><th>Serial Number</th>
  <th style="width:52px">ĐVT</th><th style="width:44px">SL</th>${extraCol ? `<th>${esc(extraCol.title)}</th>` : ''}</tr></thead>
  <tbody>${rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${esc(r.tenModel || r.tenThietBi)}</td><td class="mono">${esc(r.maThietBi)}</td>
  <td class="mono">${esc(r.serialNumber)}</td><td class="c">Chiếc</td><td class="c">1</td>${extraCol ? `<td>${extraCol.render(r)}</td>` : ''}</tr>`).join('')}
  <tr class="total"><td colspan="5" class="r">Tổng cộng</td><td class="c">${rows.length}</td>${extraCol ? '<td></td>' : ''}</tr></tbody></table>`;

export function printPhieuNhap(p) {
  const rows = p.thietBi || [];
  const total = rows.reduce((s, r) => s + Number(r.giaNhap || 0), 0);
  openPrint(`Phiếu nhập ${p.maPhieu}`, `${header('Mẫu số 01 - VT')}
  <h1>PHIẾU NHẬP KHO</h1>
  <div class="sub">Ngày ${fmtDate(p.ngayNhap)} &nbsp;—&nbsp; Số: <b>${esc(p.maPhieu)}</b>${p.trangThai === 'DA_HUY' ? ' &nbsp;<b style="color:#c00">(ĐÃ HỦY)</b>' : ''}</div>
  <div class="info">
    - Nhà cung cấp: <b>${esc(p.tenNhaCungCap)}</b><br>
    - Theo chứng từ số: ${esc(p.soChungTu || '........................')} &nbsp;&nbsp; Người giao hàng: ${esc(p.nguoiGiao || '........................')}<br>
    - Nhập tại kho: ${esc(ORG_SUB)} &nbsp;&nbsp; Ghi chú: ${esc(p.ghiChu || '')}
  </div>
  <table><thead><tr><th style="width:36px">STT</th><th>Tên thiết bị / Model</th><th>Serial Number</th><th>Vị trí</th><th>Hạn BH</th><th style="width:40px">SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
  <tbody>${rows.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${esc(r.tenModel || r.tenThietBi)}</td><td class="mono">${esc(r.serialNumber)}</td>
  <td>${esc(r.viTriKho || '')}</td><td class="c">${fmtDate(r.hanBaoHanh)}</td><td class="c">1</td><td class="r">${fmtMoney(r.giaNhap)}</td><td class="r">${fmtMoney(r.giaNhap)}</td></tr>`).join('')}
  <tr class="total"><td colspan="5" class="r">Cộng</td><td class="c">${rows.length}</td><td></td><td class="r">${fmtMoney(total)}</td></tr></tbody></table>
  <div class="note">Người lập phiếu: ${esc(p.nguoiTao || '')} — In lúc ${new Date().toLocaleString('vi-VN')}</div>
  ${signs(['Người lập phiếu', 'Người giao hàng', 'Thủ kho', 'Kế toán trưởng'])}`);
}

export function printPhieuXuat(p) {
  openPrint(`Phiếu xuất ${p.maPhieu}`, `${header('Mẫu số 02 - VT')}
  <h1>PHIẾU XUẤT KHO</h1>
  <div class="sub">Ngày ${fmtDate(p.ngayXuat)} &nbsp;—&nbsp; Số: <b>${esc(p.maPhieu)}</b>${p.trangThai === 'DA_HUY' ? ' &nbsp;<b style="color:#c00">(ĐÃ HỦY)</b>' : ''}</div>
  <div class="info">
    - Họ tên người nhận: <b>${esc(p.nguoiNhan)}</b> &nbsp;&nbsp; Bộ phận: <b>${esc(p.boPhan)}</b><br>
    - Lý do xuất kho: ${esc(p.mucDich || '')}${p.khachHang ? ` — Khách hàng / công trình: ${esc(p.khachHang)}` : ''}<br>
    - ${p.maYeuCau ? `Theo yêu cầu cấp phát số: <b>${esc(p.maYeuCau)}</b> &nbsp;&nbsp;` : ''}Xuất tại kho: ${esc(ORG_SUB)}
  </div>
  ${deviceTable(p.thietBi || [])}
  <div class="note">Người lập phiếu: ${esc(p.nguoiTao || '')} — In lúc ${new Date().toLocaleString('vi-VN')}</div>
  ${signs(['Người lập phiếu', 'Người nhận hàng', 'Thủ kho', 'Trưởng kho'])}`);
}

export function printPhieuThuHoi(p) {
  openPrint(`Phiếu thu hồi ${p.maPhieu}`, `${header('Biên bản thu hồi')}
  <h1>BIÊN BẢN THU HỒI THIẾT BỊ</h1>
  <div class="sub">Ngày ${fmtDate(p.ngayThuHoi)} &nbsp;—&nbsp; Số: <b>${esc(p.maPhieu)}</b></div>
  <div class="info">
    - Bên trả thiết bị: <b>${esc(p.nguoiTra)}</b> &nbsp;&nbsp; Bộ phận: ${esc(p.boPhan || '')}<br>
    - Bên tiếp nhận: ${esc(p.nguoiTiepNhan)} — ${esc(ORG_SUB)}<br>
    - Lý do thu hồi: ${esc(p.lyDo || '')} ${p.ghiChu ? `— ${esc(p.ghiChu)}` : ''}
  </div>
  ${deviceTable(p.thietBi || [], { title: 'Tình trạng', render: (r) => (r.tinhTrangThuHoi === 'HONG' ? `<b>Hỏng</b> ${esc(r.ghiChuThuHoi || '')}` : 'Tốt') })}
  ${signs(['Bên trả thiết bị', 'Thủ kho tiếp nhận', 'Trưởng kho'])}`);
}

export function printPhieuXuLy(p) {
  openPrint(`Phiếu ${p.maPhieu}`, `${header('Biên bản xử lý thiết bị')}
  <h1>${esc((p.tenLoai || '').toUpperCase())}</h1>
  <div class="sub">Ngày ${fmtDate(p.ngayXuLy)} &nbsp;—&nbsp; Số: <b>${esc(p.maPhieu)}</b></div>
  <div class="info">
    ${p.doiTac ? `- Đối tác: <b>${esc(p.doiTac)}</b><br>` : ''}
    ${p.soBienBan ? `- Số biên bản / quyết định: ${esc(p.soBienBan)}<br>` : ''}
    - Ghi chú: ${esc(p.ghiChu || '')}
  </div>
  ${deviceTable(p.thietBi || [], { title: 'Kết quả', render: (r) => esc(r.tenDenTrangThai || '') + (r.ghiChuXuLy ? ` - ${esc(r.ghiChuXuLy)}` : '') })}
  ${signs(p.loai === 'THANH_LY' ? ['Người lập', 'Thủ kho', 'Hội đồng thanh lý', 'Thủ trưởng đơn vị'] : ['Người lập', 'Đại diện đối tác', 'Thủ kho'])}`);
}

/** In tem QR dan len thiet bi (50 x 30 mm). */
export async function printLabels(devices) {
  const QR = (await import('qrcode')).default;
  const items = await Promise.all(devices.map(async (d) => ({
    ...d,
    qr: await QR.toDataURL(d.serialNumber, { margin: 0, width: 160, errorCorrectionLevel: 'M' }),
  })));
  openPrint('Tem QR thiết bị', `<div class="labels">${items.map((d) => `<div class="label">
    <img src="${d.qr}" alt="">
    <div class="lt"><div class="brand"><img src="${logoUrl()}" alt="">VNPT</div>
    <div class="nm">${esc(d.tenModel || d.tenThietBi)}</div>
    <div class="sn">${esc(d.serialNumber)}</div><div class="ma">${esc(d.maThietBi)}</div></div></div>`).join('')}</div>`,
  `@page { size: A4; margin: 8mm; }
   body { font-family: Arial, sans-serif; }
   .labels { display: grid; grid-template-columns: repeat(3, 62mm); gap: 3mm; }
   .label { border: 1px dashed #999; height: 32mm; padding: 2mm; display: flex; gap: 2mm; align-items: center; page-break-inside: avoid; }
   .label > img { width: 26mm; height: 26mm; }
   .lt { overflow: hidden; } .brand { display: flex; align-items: center; gap: 3px; font-weight: bold; color: #1060b0; font-size: 10px; }
   .brand img { width: 12px; height: 12px; }
   .nm { font-size: 9px; line-height: 1.2; margin: 2px 0; max-height: 22px; overflow: hidden; }
   .sn { font-family: "Courier New", monospace; font-weight: bold; font-size: 10px; word-break: break-all; }
   .ma { font-size: 9px; color: #444; }`);
}
