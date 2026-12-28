import { useMemo } from 'react';
import { useAuth } from '@/auth/AuthContext';
import { isListenerRole } from '@/auth/permissions';
import { PeriodPicker } from '@/components/DataTable';
import { Icon } from '@/components/Icons';
import { exportTrendCsv } from '@/components/PerformanceChart';
import { PageHeader } from '@/components/StatusTag';
import { useDemoStore } from '@/lib/demoStore';
import { TopSongsCard } from '@/features/overview/StudioBlocks';

export function TopChartsPage({ onInspectTrack }: { onInspectTrack: (trackId: string) => void }) {
  const { role, period, setPeriod } = useAuth();
  const { data } = useDemoStore();
  const isListener = isListenerRole(role);

  const myTracks = useMemo(
    () => data.tracks.filter((t) => (role === 'artist' ? t.artist === 'a0' : role === 'publisher' ? t.publisher === 'p0' : true)),
    [data.tracks, role]
  );

  return (
    <>
      <PageHeader
        title="Bảng xếp hạng"
        actions={
          <>
            <PeriodPicker value={period} onChange={setPeriod} />
            {!isListener ? (
              <button type="button" className="btn primary" onClick={() => exportTrendCsv(myTracks, role, period)}>
                <Icon name="download" />
                Xuất báo cáo
              </button>
            ) : null}
          </>
        }
      />
      <TopSongsCard role={role} period={period} myTracks={myTracks} full onInspect={onInspectTrack} />
    </>
  );
}
