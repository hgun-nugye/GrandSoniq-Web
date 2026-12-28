import { describe, expect, it } from 'vitest';
import { formatTime, getInitials, matchText, norm, num } from '@/lib/format';
import { sampleWave } from '@/lib/mediaDb';
import { initialData } from '@/lib/seedData';
import { computeTrendData } from '@/lib/trend';

describe('format helpers', () => {
  it('normalizes Vietnamese diacritics and đ accurately', () => {
    expect(norm('Sơn Tùng M-TP')).toBe('son tung m-tp');
    expect(norm('Đen Vâu · Đi Đu Đưa Đi')).toBe('den vau · di du dua di');
  });

  it('formats durations, numbers and initials', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(24)).toBe('0:24');
    expect(formatTime(125)).toBe('2:05');
    expect(num(2491858)).toContain('2');
    expect(getInitials('Sơn Tùng M-TP')).toBe('ST');
    expect(getInitials('')).toBe('A');
    expect(matchText('son tung', 'Sơn Tùng M-TP', 'V-Pop')).toBe(true);
    expect(matchText('rock', 'Sơn Tùng M-TP', 'V-Pop')).toBe(false);
  });
});

describe('media & demo data integrity', () => {
  it('synthesizes a valid PCM WAV blob with expected size', () => {
    const blob = sampleWave(44, 2);
    expect(blob.type).toBe('audio/wav');
    // 44-byte WAV header + 16000 Hz * 2s * 2 bytes/sample = 64044 bytes
    expect(blob.size).toBe(44 + 16000 * 2 * 2);
  });

  it('initializes seed dataset with consistent foreign keys', () => {
    const seed = initialData();
    const artistIds = new Set(seed.artists.map((a) => a.id));
    const companyIds = new Set(seed.companies.map((c) => c.id));
    const genreIds = new Set(seed.genres.map((g) => g.id));

    expect(seed.artists.length).toBeGreaterThanOrEqual(6);
    expect(seed.tracks.length).toBeGreaterThanOrEqual(10);
    for (const track of seed.tracks) {
      expect(artistIds.has(track.artist)).toBe(true);
      expect(companyIds.has(track.publisher)).toBe(true);
      if (track.genreId) {
        expect(genreIds.has(track.genreId)).toBe(true);
      }
    }
  });

  it('computes deterministic daily stream trend slices for 7, 28, and 90 days', () => {
    const seed = initialData();
    for (const days of [7, 28, 90] as const) {
      const { values, sum } = computeTrendData(seed.tracks, days);
      expect(values).toHaveLength(days);
      expect(sum).toBeGreaterThan(0);
    }
  });
});
