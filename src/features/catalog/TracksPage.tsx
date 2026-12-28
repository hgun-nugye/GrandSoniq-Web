import { useMemo } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { PAGES } from '@/auth/permissions';
import { PlayArt } from '@/components/Artwork';
import { DataTable, FilterTabs, SearchField } from '@/components/DataTable';
import { Icon } from '@/components/Icons';
import { PageHeader, StatusTag } from '@/components/StatusTag';
import { useDemoStore } from '@/lib/demoStore';
import { formatDate, matchText } from '@/lib/format';
import type { TrackKind } from '@/lib/types';

export function TracksPage({
  mode,
  onInspectTrack,
  onCreateRelease,
}: {
  mode: 'releases' | 'review' | 'catalog';
  onInspectTrack: (trackId: string) => void;
  onCreateRelease: (kind?: TrackKind) => void;
}) {
  const { role, filter, setFilter, query, setQuery } = useAuth();
  const { data, artistName, companyName } = useDemoStore();

  const isReview = mode === 'review';
  const isOwn = mode === 'releases';

  const myTracks = useMemo(
    () => data.tracks.filter((t) => (role === 'artist' ? t.artist === 'a0' : role === 'publisher' ? t.publisher === 'p0' : true)),
    [data.tracks, role]
  );

  const filterOptions: Array<[string, string]> = isReview
    ? [
        ['all', 'Chờ duyệt'],
        ['approved', 'Đã duyệt'],
        ['rejected', 'Từ chối'],
        ['removed', 'Đã gỡ'],
      ]
    : [
        ['all', 'Tất cả'],
        ['Bài hát', 'Bài hát'],
        ['Album', 'Album'],
        ...(isOwn
          ? ([
              ['draft', 'Bản nháp'],
              ['ready', 'Chờ gửi'],
              ['pending', 'Chờ duyệt'],
              ['rejected', 'Từ chối'],
              ['approved', 'Đã duyệt'],
            ] as Array<[string, string]>)
          : []),
      ];

  const items = useMemo(
    () =>
      myTracks
        .filter((t) => {
          if (!matchText(query, t.name, artistName(t), companyName(t))) return false;
          if (isReview) return t.status === (filter === 'all' ? 'pending' : filter);
          if (!isOwn && t.status !== 'approved') return false;
          return filter === 'all' || t.status === filter || t.kind === filter;
        })
        .sort((a, b) => b.created - a.created),
    [artistName, companyName, filter, isOwn, isReview, myTracks, query]
  );

  return (
    <>
      <PageHeader
        title={PAGES[mode][0]}
        actions={
          isOwn ? (
            <button type="button" className="btn primary" onClick={() => onCreateRelease()}>
              <Icon name="plus" />
              Tạo bản phát hành
            </button>
          ) : undefined
        }
      />
      <div className="toolbar">
        <FilterTabs items={filterOptions} value={filter} onChange={setFilter} />
        <SearchField placeholder="Tìm bản phát hành, nghệ sĩ" value={query} onChange={setQuery} />
      </div>
      <DataTable
        columns={[
          { label: 'Tên bản phát hành', width: 28 },
          { label: 'Loại', width: 12, cls: 'optional' },
          { label: 'Nhà phát hành', width: 18, cls: 'medium' },
          { label: 'Ngày gửi', width: 14, cls: 'optional' },
          { label: 'Trạng thái', width: 13, cls: 'medium' },
          { label: 'Thao tác', width: 15 },
        ]}
        rows={items.map((t) => [
          <div className="song-info" key={t.id}>
            <PlayArt item={t} role={role} />
            <div className="grow">
              <button type="button" className="cut title-link" onClick={() => onInspectTrack(t.id)}>
                {t.name}
              </button>
              <span className="sub cut">{artistName(t)}</span>
            </div>
          </div>,
          t.kind,
          companyName(t),
          formatDate(t.created),
          <StatusTag code={t.status} key="st" />,
          <button type="button" className="btn small" key="act" onClick={() => onInspectTrack(t.id)}>
            {isReview && t.status === 'pending' ? 'Xét duyệt' : 'Chi tiết'}
          </button>,
        ])}
      />
    </>
  );
}
