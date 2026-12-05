/**
 * Tim kiem tieng Viet: khong phan biet hoa/thuong, khong phan biet dau, nhieu tu khong can dung thu tu.
 *   match('zte 670', 'ONT GPON ZTE F670L')   -> true
 *   match('bo phat', 'Bộ phát Wi-Fi Mesh')     -> true
 */
export function fold(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function tokens(q) {
  return fold(q).split(/\s+/).filter(Boolean);
}

/** Moi tu trong cau tim phai xuat hien trong it nhat mot truong. */
export function match(q, ...fields) {
  const t = tokens(q);
  if (!t.length) return true;
  const hay = fold(fields.flat().filter((x) => x != null).join(' '));
  return t.every((w) => hay.includes(w));
}

/** Dung cho Select / AutoComplete cua Ant Design. */
export const selectFilter = (input, option) => match(input, option?.label ?? option?.value);
