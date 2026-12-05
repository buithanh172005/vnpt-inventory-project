import { Modal } from 'antd';

/** Hoi lai truoc khi dong form con du lieu chua luu (tranh "nhap xong bi mat"). */
export function guardClose(dirty, close) {
  if (!dirty) {
    close();
    return;
  }
  Modal.confirm({
    title: 'Bỏ dữ liệu đang nhập?',
    content: 'Các thông tin vừa nhập / quét chưa được lưu sẽ bị mất.',
    okText: 'Bỏ và đóng',
    okButtonProps: { danger: true },
    cancelText: 'Tiếp tục nhập',
    centered: true,
    onOk: close,
  });
}
