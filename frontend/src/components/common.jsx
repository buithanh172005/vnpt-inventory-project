import { useEffect, useRef, useState } from 'react';
import { Card, Empty, Grid, Pagination, Skeleton, Table, Tag, Tooltip } from 'antd';
import { DEVICE_STATUS, REQ_STATUS, TX_TYPES, fmtNum } from '../utils/format';

export const useIsMobile = () => {
  const s = Grid.useBreakpoint();
  return !s.md;
};

export function PageHeader({ title, subtitle, extra, icon }) {
  return (
    <div className="page-header">
      <div className="page-header-text">
        <h1>
          {icon && <span className="page-header-icon">{icon}</span>}
          {title}
        </h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {extra && <div className="page-header-extra">{extra}</div>}
    </div>
  );
}

export function StatusTag({ value }) {
  const s = DEVICE_STATUS[value];
  return <Tag color={s?.color || 'default'} className="tag-pill">{s?.label || value || '—'}</Tag>;
}

export function TxTag({ value }) {
  const s = TX_TYPES[value];
  return <Tag color={s?.color || 'default'} className="tag-pill">{s?.label || value}</Tag>;
}

export function ReqTag({ value }) {
  const s = REQ_STATUS[value];
  return <Tag color={s?.color || 'default'} className="tag-pill">{s?.label || value}</Tag>;
}

export function DocTag({ value }) {
  if (value === 'DA_HUY') return <Tag color="red" className="tag-pill">Đã hủy</Tag>;
  return <Tag color="green" className="tag-pill">Hoàn thành</Tag>;
}

export function Mono({ children, copy }) {
  return (
    <span className="mono" title={copy ? 'Bấm để sao chép' : undefined}
      onClick={copy ? (e) => { e.stopPropagation(); navigator.clipboard?.writeText(String(children)); } : undefined}>
      {children}
    </span>
  );
}

/** So dem chay tu 0 len gia tri (hieu ung muot khi mo trang). */
export function CountUp({ value, format = fmtNum, duration = 900 }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const target = Number(value || 0);
    if (window.__VNPT_LITE__) {
      from.current = target;
      const id = requestAnimationFrame(() => setV(target));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    const begin = from.current;
    let raf;
    const step = (t) => {
      const p = Math.max(0, Math.min(1, (t - start) / duration));
      const e = 1 - Math.pow(1 - p, 3);
      setV(begin + (target - begin) * e);
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format(Math.round(v))}</>;
}

export function KpiCard({ title, value, icon, tone = 'blue', foot, onClick, loading, format }) {
  return (
    <Card className={`kpi-card tone-${tone} ${onClick ? 'clickable' : ''}`} onClick={onClick} variant="borderless">
      {loading ? (
        <Skeleton active paragraph={{ rows: 1 }} title={false} />
      ) : (
        <>
          <div className="kpi-top">
            <span className="kpi-title">{title}</span>
            <span className="kpi-icon">{icon}</span>
          </div>
          <div className="kpi-value"><CountUp value={value} format={format} /></div>
          {foot && <div className="kpi-foot">{foot}</div>}
        </>
      )}
    </Card>
  );
}

/**
 * Bang du lieu tu thich ung: man hinh rong -> Table; dien thoai -> danh sach the (card).
 * mobileRender(record) tra ve noi dung mot the.
 */
export function DataView({ columns, dataSource, rowKey = 'id', loading, mobileRender, onRowClick, pagination,
  rowSelection, scrollX, size = 'middle', emptyText = 'Chưa có dữ liệu', summary, rowClassName, onTableChange, expandable }) {
  const isMobile = useIsMobile();
  const [page, setPage] = useState(1);
  if (isMobile && mobileRender) {
    const isServer = pagination && pagination.total != null && pagination.onChange;
    const pageSize = pagination?.pageSize || 10;
    const current = isServer ? pagination.current : page;
    const list = isServer ? dataSource : (dataSource || []).slice((current - 1) * pageSize, current * pageSize);
    const total = isServer ? pagination.total : (dataSource || []).length;
    if (loading && !(dataSource || []).length) {
      return <div className="m-list">{[1, 2, 3].map((i) => <Card key={i} className="m-card"><Skeleton active /></Card>)}</div>;
    }
    if (!total) return <Empty description={emptyText} className="m-empty" />;
    return (
      <div className="m-list">
        {list.map((r) => (
          <Card key={typeof rowKey === 'function' ? rowKey(r) : r[rowKey]} className="m-card fade-in"
            onClick={onRowClick ? () => onRowClick(r) : undefined} size="small">
            {mobileRender(r)}
          </Card>
        ))}
        {pagination !== false && total > pageSize && (
          <Pagination simple current={current} pageSize={pageSize} total={total} className="m-pagination"
            onChange={(p, s) => (isServer ? pagination.onChange(p, s) : setPage(p))} />
        )}
      </div>
    );
  }
  return (
    <Table
      columns={columns}
      dataSource={dataSource}
      rowKey={rowKey}
      loading={loading}
      size={size}
      rowSelection={rowSelection}
      scroll={{ x: scrollX || 'max-content' }}
      locale={{ emptyText: <Empty description={emptyText} /> }}
      onRow={onRowClick ? (r) => ({ onClick: () => onRowClick(r), className: 'row-clickable' }) : undefined}
      rowClassName={rowClassName}
      summary={summary}
      onChange={onTableChange}
      expandable={expandable}
      pagination={pagination === false ? false : {
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50, 100],
        showTotal: (t, r) => `${r[0]}-${r[1]} / ${fmtNum(t)}`,
        defaultPageSize: 10,
        ...(pagination || {}),
      }}
    />
  );
}

/** Dong thong tin nho trong the di dong. */
export function MRow({ label, children }) {
  return (
    <div className="m-row">
      <span className="m-label">{label}</span>
      <span className="m-value">{children ?? '—'}</span>
    </div>
  );
}

export function Hint({ title, children }) {
  return <Tooltip title={title}>{children}</Tooltip>;
}
