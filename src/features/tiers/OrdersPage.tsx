import { useState } from 'react';
import { DataTable } from '@/components/DataTable';
import { DialogModal, InfoList } from '@/components/DialogModal';
import { PageHeader } from '@/components/StatusTag';
import { useDemoStore } from '@/lib/useDemoStore';
import { formatDate, num } from '@/lib/format';
import type { OrderRecord } from '@/lib/types';

export function OrdersPage() {
  const { data } = useDemoStore();
  const [selected, setSelected] = useState<OrderRecord | null>(null);

  const userName = (id: string) => data.users.find((u) => u.id === id)?.name || id;

  return (
    <>
      <PageHeader title="Giao dịch & thuê bao" />
      <DataTable
        columns={[
          { label: 'Tài khoản', width: 27 },
          { label: 'Mã giao dịch', width: 15, cls: 'medium' },
          { label: 'Ngày', width: 17, cls: 'optional' },
          { label: 'Số tiền', width: 16, cls: 'medium' },
          { label: 'Trạng thái', width: 25 },
        ]}
        rows={data.orders.map((o) => [
          <span key={o.id}>
            <button type="button" className="title-link" onClick={() => setSelected(o)}>
              {userName(o.user)}
            </button>
            <small className="sub">Premium</small>
          </span>,
          o.id,
          formatDate(o.created),
          `${num(o.amount)} ₫`,
          <button key="st" type="button" onClick={() => setSelected(o)}>
            {o.status}
          </button>,
        ])}
      />

      <DialogModal open={!!selected} title={selected ? `Giao dịch ${selected.id}` : ''} onClose={() => setSelected(null)}>
        {selected ? (
          <InfoList
            rows={[
              ['Tài khoản', userName(selected.user)],
              ['Gói', 'Premium'],
              ['Số tiền', `${num(selected.amount)} ₫`],
              ['Thời gian', formatDate(selected.created)],
              ['Trạng thái', selected.status],
            ]}
          />
        ) : null}
      </DialogModal>
    </>
  );
}
