import { useAuth } from '@/auth/AuthContext';
import { SearchField } from '@/components/DataTable';
import { Icon } from '@/components/Icons';
import { EmptyState, PageHeader } from '@/components/StatusTag';
import { useDemoStore } from '@/lib/demoStore';
import { formatDateTime, matchText } from '@/lib/format';

export function AuditPage() {
  const { query, setQuery } = useAuth();
  const { data } = useDemoStore();

  const rows = data.audit.filter((a) => matchText(query, a.who, a.what, a.target, a.note));

  return (
    <>
      <PageHeader
        title="Nhật ký thao tác"
        actions={<SearchField placeholder="Tìm thao tác hoặc tài khoản" value={query} onChange={setQuery} />}
      />
      {rows.length ? (
        rows.map((a, i) => (
          <div key={i} className="history">
            <Icon name="clock" />
            <div className="grow">
              <strong>{a.what}</strong>
              <span className="sub">
                {a.who} · {a.target}
                {a.note ? ` · ${a.note}` : ''}
              </span>
            </div>
            <small>{formatDateTime(a.at)}</small>
          </div>
        ))
      ) : (
        <EmptyState />
      )}
    </>
  );
}
