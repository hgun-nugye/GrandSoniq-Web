import { useState } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { DataTable, FilterTabs } from '@/components/DataTable';
import { DialogModal, InfoList } from '@/components/DialogModal';
import { PageHeader, StatusTag } from '@/components/StatusTag';
import { useAudio } from '@/lib/audioContext';
import { useDemoStore } from '@/lib/demoStore';
import { STATE_LABELS } from '@/lib/format';
import type { ReportRecord } from '@/lib/types';

export function ReportsPage() {
  const { role, filter, setFilter } = useAuth();
  const { data, mutate, visibleLists } = useDemoStore();
  const { currentSongId, stopPlayer } = useAudio();

  const [selected, setSelected] = useState<ReportRecord | null>(null);
  const [result, setResult] = useState<'dismissed' | 'resolved'>('dismissed');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const rows = data.reports.filter((r) => filter === 'all' || (filter === 'open') === (r.status === 'open'));

  const openReport = (r: ReportRecord) => {
    setSelected(r);
    setResult('dismissed');
    setNote('');
    setError('');
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const trimmed = note.trim();
    if (!trimmed) {
      setError('Hãy nhập đầy đủ nội dung bắt buộc.');
      return;
    }
    const nextSpot = visibleLists().find((x) => x.enabled && x.id !== selected.target)?.id;
    mutate(
      (prev) => ({
        ...prev,
        reports: prev.reports.map((r) =>
          r.id === selected.id
            ? { ...r, status: result, note: trimmed, hidden: result === 'resolved' && r.kind === 'Bình luận' }
            : r
        ),
        tracks:
          result === 'resolved' && selected.target
            ? prev.tracks.map((t) => (t.id === selected.target ? { ...t, status: 'removed', note: trimmed } : t))
            : prev.tracks,
        lists:
          result === 'resolved' && selected.target
            ? prev.lists.map((l) => (l.id === selected.target ? { ...l, removed: true } : l))
            : prev.lists,
        spotlight:
          result === 'resolved' && prev.spotlight === selected.target && nextSpot ? nextSpot : prev.spotlight,
      }),
      {
        toast: 'Đã xử lý báo cáo.',
        audit: {
          role,
          what: result === 'resolved' ? 'Gỡ nội dung' : 'Bỏ qua báo cáo',
          target: selected.name,
          note: trimmed,
        },
      }
    );
    if (result === 'resolved' && selected.target && currentSongId === selected.target) {
      stopPlayer();
    }
    setSelected(null);
  };

  return (
    <>
      <PageHeader title="Báo cáo vi phạm" />
      <div className="toolbar">
        <FilterTabs
          items={[
            ['all', 'Tất cả'],
            ['open', 'Chờ xử lý'],
            ['closed', 'Đã xử lý'],
          ]}
          value={filter}
          onChange={setFilter}
        />
      </div>
      <DataTable
        columns={[
          { label: 'Nội dung', width: 40 },
          { label: 'Loại', width: 17, cls: 'medium' },
          { label: 'Trạng thái', width: 20, cls: 'medium' },
          { label: 'Thao tác', width: 23 },
        ]}
        rows={rows.map((r) => [
          <span key={r.id}>
            <b>{r.name}</b>
            <small className="sub">{r.id}</small>
          </span>,
          r.kind,
          <StatusTag key="st" code={r.status} />,
          <button key="act" type="button" className="btn small" onClick={() => openReport(r)}>
            {r.status === 'open' ? 'Xử lý' : 'Chi tiết'}
          </button>,
        ])}
      />

      <DialogModal
        open={!!selected}
        title={selected ? (selected.status === 'open' ? `Báo cáo ${selected.id}` : selected.id) : ''}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          selected.status !== 'open' ? (
            <InfoList
              rows={[
                ['Nội dung', selected.name],
                ['Loại', selected.kind],
                ['Lý do báo cáo', selected.reason],
                ['Kết quả', STATE_LABELS[selected.status] || selected.status],
                ['Ghi chú', selected.note || ''],
              ]}
            />
          ) : (
            <form onSubmit={handleConfirm}>
              <div className="form-grid">
                <InfoList
                  rows={[
                    ['Nội dung', selected.name],
                    ['Loại', selected.kind],
                    ['Lý do báo cáo', selected.reason],
                  ]}
                />
                <label className="field">
                  Quyết định
                  <select value={result} onChange={(e) => setResult(e.target.value as 'dismissed' | 'resolved')}>
                    <option value="dismissed">Bỏ qua báo cáo</option>
                    <option value="resolved">Gỡ nội dung vi phạm</option>
                  </select>
                </label>
                <label className="field">
                  Ghi chú xử lý
                  <textarea maxLength={400} required value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
              </div>
              {error ? <p className="error" role="alert">{error}</p> : null}
              <div className="modal-actions">
                <button type="button" className="btn" onClick={() => setSelected(null)}>
                  Hủy
                </button>
                <button type="submit" className="btn primary">
                  Xác nhận
                </button>
              </div>
            </form>
          )
        ) : null}
      </DialogModal>
    </>
  );
}
