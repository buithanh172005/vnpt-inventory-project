import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, DatePicker, Input, Select, Space, Table, Tag, message } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import axiosClient from '../api/axiosClient';
import dayjs from 'dayjs';

const labels = {
  NHAP_KHO: 'Nhập kho',
  XUAT_KHO: 'Xuất kho',
  THU_HOI: 'Thu hồi'
};

const colors = {
  NHAP_KHO: 'green',
  XUAT_KHO: 'blue',
  THU_HOI: 'orange'
};

export default function LichSuGiaoDich() {
  const [data, setData] = useState([]);
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [type, setType] = useState();
  const [date, setDate] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [historyRes, deviceRes] = await Promise.all([
        axiosClient.get('/lich-su'),
        axiosClient.get('/thiet-bi')
      ]);
      setData(Array.isArray(historyRes.data) ? historyRes.data : []);
      setDevices(Array.isArray(deviceRes.data) ? deviceRes.data : []);
    } catch {
      message.error('Không tải được lịch sử giao dịch.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const deviceMap = useMemo(
    () => new Map(devices.map(x => [x.id, x])),
    [devices]
  );

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return data.filter(x => {
      const tb = deviceMap.get(x.thietBiId);
      const text = [
        x.ghiChu, x.nguoiThucHien, x.loaiGiaoDich,
        tb?.serialNumber, tb?.tenThietBi, tb?.maThietBi
      ].join(' ').toLowerCase();
      const sameDay = !date || (x.thoiGian && dayjs(x.thoiGian).isSame(date, 'day'));
      return (!q || text.includes(q)) && (!type || x.loaiGiaoDich === type) && sameDay;
    });
  }, [data, deviceMap, keyword, type, date]);

  const columns = [
    { title: 'Thời gian', dataIndex: 'thoiGian', key: 'thoiGian', width:165,
      render:v=>v?dayjs(v).format('DD/MM/YYYY HH:mm'):'—' },
    { title: 'Loại giao dịch', dataIndex: 'loaiGiaoDich', key: 'loaiGiaoDich', width:130,
      render:v=><Tag color={colors[v] || 'default'}>{labels[v] || v}</Tag> },
    { title: 'Thiết bị', key: 'device',
      render:(_,x)=>{
        const tb=deviceMap.get(x.thietBiId);
        return tb ? `${tb.tenThietBi} (${tb.serialNumber})` : `ID: ${x.thietBiId}`;
      } },
    { title: 'Người thực hiện', dataIndex: 'nguoiThucHien', key: 'nguoiThucHien', width:160 },
    { title: 'Nội dung', dataIndex: 'ghiChu', key: 'ghiChu' }
  ];

  return <div>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18,flexWrap:'wrap',gap:12}}>
      <div>
        <h2 style={{margin:0}}>Lịch sử giao dịch toàn kho</h2>
        <div style={{color:'#718096',marginTop:5}}>Theo dõi các hoạt động nhập kho, xuất kho và thu hồi</div>
      </div>
      <Button icon={<ReloadOutlined />} onClick={load}>Làm mới</Button>
    </div>
    <Card style={{marginBottom:16}}>
      <Space wrap style={{width:'100%'}}>
        <Input allowClear prefix={<SearchOutlined />} placeholder="Tìm Serial, tên thiết bị, người thực hiện..."
          value={keyword} onChange={e=>setKeyword(e.target.value)} style={{width:300,maxWidth:'100%'}}/>
        <Select allowClear placeholder="Loại giao dịch" style={{width:170}}
          value={type} onChange={setType}
          options={[
            {value:'NHAP_KHO',label:'Nhập kho'},
            {value:'XUAT_KHO',label:'Xuất kho'},
            {value:'THU_HOI',label:'Thu hồi'}
          ]}/>
        <DatePicker allowClear placeholder="Lọc theo ngày" format="DD/MM/YYYY"
          value={date} onChange={setDate}/>
      </Space>
      <div style={{marginTop:12,color:'#718096',fontSize:13}}>
        Đang hiển thị {filtered.length} / {data.length} giao dịch
      </div>
    </Card>
    <Card styles={{body:{padding:0}}}>
      <Table rowKey="id" columns={columns} dataSource={filtered} loading={loading}
        scroll={{x:900}} pagination={{pageSize:15,showTotal:t=>`Tổng ${t} giao dịch`}}/>
    </Card>
  </div>;
}