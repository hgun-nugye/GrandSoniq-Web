export function norm(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .trim();
}

export function num(value: number): string {
  return Math.round(value).toLocaleString('vi-VN');
}

export function formatTime(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  return `${Math.floor(safe / 60)}:${String(Math.floor(safe % 60)).padStart(2, '0')}`;
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString('vi-VN');
}

export function uid(): string {
  return crypto.randomUUID();
}

export function getInitials(name: string): string {
  return (
    String(name || 'A')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'A'
  );
}

export const STATE_LABELS: Record<string, string> = {
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  draft: 'Bản nháp',
  pending: 'Chờ duyệt',
  removed: 'Đã gỡ',
  active: 'Hoạt động',
  locked: 'Đã khóa',
  open: 'Chờ xử lý',
  resolved: 'Đã xử lý',
  dismissed: 'Đã bỏ qua',
  ready: 'Chờ gửi',
  expired: 'Hết hạn',
};

export const ADMIN_ROLE_LABELS: Record<string, string> = {
  listener: 'Người nghe',
  artist: 'Nghệ sĩ',
  publisher: 'Nhà phát hành',
  editor: 'Biên tập viên',
  admin: 'Quản trị viên',
};

export const DAY_MS = 86400000;
export const STORE_KEY = 'grandsoniq-console-v2';

export function matchText(query: string, ...values: Array<string | undefined>): boolean {
  const q = norm(query);
  if (!q) return true;
  return values.some((v) => norm(v).includes(q));
}
