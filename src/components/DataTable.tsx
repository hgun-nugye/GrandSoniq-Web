import { EmptyState } from '@/components/StatusTag';
import { Icon } from '@/components/Icons';

export interface TableColumn {
  label: string;
  width: number;
  cls?: '' | 'optional' | 'medium';
}

export function DataTable({
  columns,
  rows,
  emptyMessage,
}: {
  columns: TableColumn[];
  rows: React.ReactNode[][];
  emptyMessage?: string;
}) {
  if (!rows.length) return <EmptyState message={emptyMessage} />;
  return (
    <table className="table">
      <thead>
        <tr>
          {columns.map((col, idx) => (
            <th key={idx} scope="col" className={col.cls || ''} style={{ width: `${col.width}%` }}>
              {col.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((cells, rIdx) => (
          <tr key={rIdx}>
            {cells.map((cell, cIdx) => (
              <td key={cIdx} className={columns[cIdx]?.cls || ''}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FilterTabs({
  items,
  value,
  onChange,
}: {
  items: Array<[string, string]>;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="tabs">
      {items.map(([key, label]) => (
        <button
          key={key}
          type="button"
          className="filter"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({
  id = 'find',
  placeholder,
  value,
  onChange,
}: {
  id?: string;
  placeholder: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <label className="search-field">
      <Icon name="search" />
      <input
        type="search"
        autoComplete="off"
        aria-label={placeholder}
        id={id}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function PeriodPicker({
  value,
  onChange,
}: {
  value: 7 | 28 | 90;
  onChange: (next: 7 | 28 | 90) => void;
}) {
  return (
    <label className="select">
      <Icon name="calendar" className="icon before" />
      <select
        aria-label="Khoảng thống kê"
        id="period"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) as 7 | 28 | 90)}
      >
        <option value={7}>7 ngày qua</option>
        <option value={28}>28 ngày qua</option>
        <option value={90}>90 ngày qua</option>
      </select>
      <Icon name="down" />
    </label>
  );
}
