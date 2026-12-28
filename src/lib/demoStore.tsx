import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DAY_MS, norm, STORE_KEY } from '@/lib/format';
import { loadStoredAssets, putFiles } from '@/lib/mediaDb';
import type {
  AccountProfile,
  AdminRole,
  Artist,
  BannerTargetType,
  Company,
  DemoState,
  EditorialList,
  Genre,
  HomeBanner,
  ListeningRoom,
  OrderRecord,
  PlaylistAccess,
  ReportRecord,
  RoleKey,
  Track,
  UserRecord,
  UserSettings,
} from '@/lib/types';
import { accessSummary, ROLES } from '@/auth/permissions';

const DEFAULT_SETTINGS: UserSettings = {
  streamQuality: 'high',
  downloadQuality: 'normal',
  dataSaver: false,
  wifiOnly: true,
  autoplay: true,
  gapless: true,
  replayGain: true,
  eq: 'Phẳng',
  crossfade: 0,
  notifSecurity: true,
  notifReleases: true,
  notifPremium: true,
  notifSystem: true,
  lang: 'vi',
};

export function initialData(): DemoState {
  const currentTime = Date.now();
  const artists: Artist[] = ['Sơn Tùng M-TP', 'Đen Vâu', 'HIEUTHUHAI', 'Phương Mỹ Chi', 'Bích Phương', 'Binz'].map(
    (name, i) => ({
      id: 'a' + i,
      name,
      photo: i,
      bio: i === 0 ? 'Ca sĩ / Nhạc sĩ V-Pop — quản lý trực tiếp từ Studio Nghệ sĩ.' : 'Hồ sơ nghệ sĩ trong hệ thống GrandSoniq.',
      verified: i < 4,
      hasRealAvatar: i < 4,
    })
  );
  const companies: Company[] = ['Sóng Records', 'VMusic', 'The Masked Singer VN'].map((name, i) => ({
    id: 'p' + i,
    name,
    rep: ['Khánh Duy', 'Hoàng Tùng', 'Lan Vy'][i],
    active: true,
    verified: i < 2,
  }));
  const genres: Genre[] = [
    { id: 'vpop', name: 'V-Pop' },
    { id: 'ballad', name: 'Ballad' },
    { id: 'rap', name: 'Rap / Hip-Hop' },
    { id: 'indie', name: 'Indie' },
    { id: 'pop', name: 'Pop' },
    { id: 'rnb', name: 'R&B' },
    { id: 'edm', name: 'EDM' },
    { id: 'acoustic', name: 'Acoustic' },
  ];
  const releaseDaysAgo = [17, 7, 23, 13, 5, 29, 10, 2];
  const rawTracks: Array<[string, number, number, number, number, string, boolean]> = [
    ['Chúng Ta Của Tương Lai', 0, 0, 0, 2491858, 'vpop', true],
    ['Lối Nhỏ', 1, 1, 0, 1922590, 'rap', false],
    ['Ngủ Một Mình', 2, 2, 1, 1638422, 'rap', true],
    ['Vũ Trụ Có Anh', 3, 3, 1, 1311050, 'vpop', false],
    ['Đi Đu Đưa Đi', 4, 4, 2, 926316, 'pop', false],
    ['Bigcityboi', 5, 5, 2, 750390, 'rap', true],
    ['Nơi Này Có Anh', 0, 6, 0, 649004, 'ballad', false],
    ['Đừng Làm Trái Tim Anh Đau', 0, 7, 0, 417861, 'vpop', true],
    ['Bản demo phòng thu', 0, 5, 0, 0, 'vpop', false],
    ['Đèn phố đêm', 1, 8, 0, 0, 'indie', false],
    ['Tuyển tập Mưa', 0, 9, 0, 0, 'ballad', false],
    ['Nhịp thở', 3, 3, 1, 0, 'vpop', false],
    ['Nghiêng', 4, 1, 1, 0, 'rnb', false],
    ['Album Sóng', 2, 6, 2, 0, 'rap', false],
  ];
  const tracks: Track[] = rawTracks.map(([name, artist, art, publisher, plays, genreId, isPremium], i) => ({
    id: 't' + i,
    name,
    artist: 'a' + artist,
    art,
    publisher: 'p' + publisher,
    plays,
    genreId,
    genre: genres.find((g) => g.id === genreId)?.name || 'V-Pop',
    isPremium,
    credits: [
      { artistId: 'a' + artist, role: 'main' },
      ...(i === 0 ? [{ artistId: 'a2', role: 'producer' as const }] : i === 3 ? [{ artistId: 'a5', role: 'featured' as const }] : []),
    ],
    audioTiers: { normal: true, high: true, lossless: i % 2 === 0 },
    hasCanvas: i === 0 || i === 3 || i === 8,
    hasLyrics: i % 2 === 0,
    kind: i === 10 || i === 13 ? 'Album' : 'Bài hát',
    songs: i === 10 ? ['t6', 't7'] : i === 13 ? ['t2'] : [],
    status: plays ? 'approved' : i === 12 ? 'draft' : 'pending',
    created: currentTime - (plays ? releaseDaysAgo[i] : i - 8) * DAY_MS,
  }));

  const roleMap: Record<number, AdminRole> = { 2: 'editor', 3: 'publisher', 5: 'admin', 7: 'artist' };
  const users: UserRecord[] = [
    'Thanh Hà',
    'Gia Huy',
    'Thảo Linh',
    'Khánh Duy',
    'Mai Phương',
    'Minh Anh',
    'Quang Khải',
    'Sơn Tùng M-TP',
  ].map((name, i) => ({
    id: 'GS-' + (101 + i),
    name,
    email: i === 7 ? 'huonghuong1250@gmail.com' : norm(name).replaceAll(' ', '') + '@grandsoniq.demo',
    tier: i === 2 || i === 4 || i === 1 ? 'Premium' : 'Free',
    locked: i === 6,
    role: roleMap[i] || 'listener',
    note: i === 6 ? 'Vi phạm chính sách Live Jam' : '',
  }));

  const reports: ReportRecord[] = [
    {
      id: 'BC-241',
      kind: 'song_issue',
      target: 't3',
      name: 'Vũ Trụ Có Anh',
      reason: 'Bản ghi có đoạn trùng với bản thu khác. Vui lòng kiểm tra nguồn phát hành.',
      status: 'open',
    },
    {
      id: 'BC-240',
      kind: 'bug_report',
      name: 'Lỗi đồng bộ lời karaoke',
      reason: 'Lời bài hát bị lệch khoảng 2 giây trên thiết bị Android 13.',
      status: 'open',
    },
    {
      id: 'BC-239',
      kind: 'feedback',
      target: 'l2',
      name: 'Đề xuất chế độ hẹn giờ tắt',
      reason: 'Thêm tùy chọn tắt nhạc sau khi kết thúc bài hiện tại.',
      status: 'open',
    },
  ];

  const artistReports = [
    {
      id: 'YC-102',
      songId: 't6',
      songTitle: 'Nơi Này Có Anh',
      publisherId: 'p0',
      artistId: 'a0',
      reason: 'Cập nhật lại tên nhà sản xuất và thay file LRC chuẩn thời gian.',
      status: 'open' as const,
      reply: '',
      at: currentTime - DAY_MS,
    },
  ];

  const lists: EditorialList[] = (
    [
      ['Chạm mùa mới', 4],
      ['V-Pop Hôm Nay', 0],
      ['Đêm Indie Việt', 8],
      ['Rap Việt Đỉnh Cao', 5],
      ['Chuyện tháng 12', 1],
    ] as Array<[string, number]>
  ).map(([name, art], i) => ({ name, art, id: 'l' + i, enabled: true }));

  const banners: HomeBanner[] = [
    {
      id: 'bn1',
      title: 'Ra mắt GrandSoniq v1.2.0',
      subtitle: 'Vinyl disc, Canvas video & Widget chạy nền',
      targetType: 'news',
      targetId: '',
      active: true,
      hasAttachment: true,
      attachmentName: 'release_notes_v1.2.pdf',
    },
    {
      id: 'bn2',
      title: 'Chúng Ta Của Tương Lai',
      subtitle: 'Đĩa đơn nổi bật tuần này',
      targetType: 'song',
      targetId: 't0',
      active: true,
      hasAttachment: false,
      attachmentName: '',
    },
    {
      id: 'bn3',
      title: 'V-Pop Hôm Nay',
      subtitle: 'Playlist biên tập mỗi ngày',
      targetType: 'playlist',
      targetId: 'l1',
      active: true,
      hasAttachment: false,
      attachmentName: '',
    },
  ];

  const rooms: ListeningRoom[] = [
    {
      id: 'rm_01',
      name: 'Đêm Chill V-Pop',
      host: 'Thanh Hà',
      hostId: 'GS-101',
      members: 4,
      maxMembers: 6,
      track: 'Chúng Ta Của Tương Lai',
      isPlaying: true,
      active: true,
    },
    {
      id: 'rm_02',
      name: 'Rap Việt Cuối Tuần',
      host: 'Mai Phương',
      hostId: 'GS-105',
      members: 3,
      maxMembers: 6,
      track: 'Bigcityboi',
      isPlaying: true,
      active: true,
    },
  ];

  const exports = [
    { id: 'EX-91', uidHash: 'a9f4c2***81b', playlists: 4, favorites: 28, following: 12, at: currentTime - 2 * DAY_MS },
    { id: 'EX-90', uidHash: '31e0bd***04c', playlists: 2, favorites: 15, following: 6, at: currentTime - 5 * DAY_MS },
  ];

  const orders: OrderRecord[] = users
    .filter((x) => x.tier === 'Premium')
    .map((u, i) => ({
      id: 'GD-' + (4580 - i),
      user: u.id,
      amount: 59000,
      created: currentTime - i * DAY_MS,
      status: i === 2 ? 'Đang xử lý' : 'Thành công',
    }));

  const subscriptions = orders
    .filter((o) => o.status === 'Thành công')
    .map((o, i) => ({
      id: 'SUB-' + (301 + i),
      orderId: o.id,
      user: o.user,
      amount: o.amount,
      status: (o.user === 'GS-102' ? 'expired' : 'active') as 'active' | 'expired',
      endDate: currentTime + (o.user === 'GS-102' ? -5 : 25) * DAY_MS,
    }));

  return {
    artists,
    companies,
    genres,
    tracks,
    users,
    reports,
    artistReports,
    lists,
    banners,
    rooms,
    exports,
    orders,
    subscriptions,
    spotlight: 'l0',
    ranking: tracks.filter((t) => t.plays).map((t) => t.id),
    plans: [
      { name: 'Khách', preview: 30, ai: 0, quality: '128 kbps' },
      { name: 'Free', skip: 6, ai: 0, quality: 'Tiêu chuẩn' },
      { name: 'Premium', ai: 50, quality: 'Lossless' },
    ],
    audit: [
      { who: 'Thảo Linh', what: 'Cập nhật playlist nổi bật', target: 'V-Pop Hôm Nay', at: currentTime - 1350000 },
      { who: 'Minh Anh', what: 'Khóa tài khoản', target: 'Quang Khải', at: currentTime - 5600000 },
    ],
    accountProfiles: {},
    favorites: ['t0', 't1'],
    userPlaylists: [{ id: 'up_1', name: 'Nhạc nghe buổi tối', access: 'private', songs: ['t0', 't6'] }],
    userSettings: { ...DEFAULT_SETTINGS },
    seen: 0,
  };
}

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return initialData();
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed.tracks || !parsed.artists || !parsed.plans) return initialData();
    if (!parsed.userSettings) parsed.userSettings = { ...DEFAULT_SETTINGS };
    if (!parsed.favorites) parsed.favorites = ['t0', 't1'];
    if (!parsed.userPlaylists) parsed.userPlaylists = [{ id: 'up_1', name: 'Nhạc nghe buổi tối', access: 'private', songs: ['t0', 't6'] }];
    if (!parsed.accountProfiles) parsed.accountProfiles = {};
    return parsed;
  } catch {
    return initialData();
  }
}

export interface DemoStoreContextValue {
  data: DemoState;
  mediaURLs: Map<string, string>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  artistName: (t: Track) => string;
  companyName: (t: Track) => string;
  visibleLists: () => EditorialList[];
  publishedSongs: () => Track[];
  currentProfile: (role: RoleKey) => { name: string; email: string; gender: string; birthDate: string };
  effectiveQualityLabel: (role: RoleKey) => string;
  saveFiles: (files: Array<[string, File]>) => Promise<void>;
  mutate: (
    updater: (prev: DemoState) => DemoState,
    opts?: { toast?: string; audit?: { role: RoleKey; what: string; target: string; note?: string } }
  ) => void;
  updateSettings: (patch: Partial<UserSettings>, toastMsg?: string) => void;
  updateAccountProfile: (role: RoleKey, profile: AccountProfile) => void;
  toggleFavorite: (trackId: string, role: RoleKey) => void;
  createUserPlaylist: (name: string, access: PlaylistAccess, role: RoleKey) => void;
  updateUserPlaylist: (id: string, name: string, access: PlaylistAccess, role: RoleKey) => void;
  exportPersonalData: (role: RoleKey) => void;
  sendFeedback: (kind: string, title: string, reason: string, role: RoleKey) => void;
  createGenre: (name: string, role: RoleKey) => void;
  deleteGenre: (id: string, role: RoleKey) => boolean;
  createRoom: (name: string, songId: string, role: RoleKey) => void;
  closeRoom: (id: string, lockHost: boolean, role: RoleKey) => void;
  createBanner: (title: string, subtitle: string, targetType: BannerTargetType, attachment: string, role: RoleKey) => void;
  toggleBanner: (id: string, role: RoleKey) => void;
  deleteBanner: (id: string, role: RoleKey) => void;
  submitArtistReport: (songId: string, reason: string, role: RoleKey) => void;
  resolveArtistReport: (id: string, reply: string, role: RoleKey) => void;
  markNotificationsSeen: () => void;
  resetDemo: () => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<DemoState>(loadState);
  const [mediaURLs, setMediaURLs] = useState<Map<string, string>>(() => new Map());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const loadedKeysRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToastMessage(null), 3000);
  }, []);

  useEffect(() => {
    if (loadedKeysRef.current) return;
    loadedKeysRef.current = true;
    const keys = [...data.tracks, ...data.artists, ...data.lists]
      .flatMap((item) => [item.cover, 'audio' in item ? item.audio : undefined])
      .filter((k): k is string => !!k);
    if (!keys.length) return;
    loadStoredAssets(keys).then((entries) => {
      if (!entries.length) return;
      setMediaURLs((prev) => {
        const next = new Map(prev);
        for (const [k, url] of entries) next.set(k, url);
        return next;
      });
    });
  }, [data.artists, data.lists, data.tracks]);

  const persist = useCallback((next: DemoState): boolean => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }, []);

  const mutate = useCallback(
    (
      updater: (prev: DemoState) => DemoState,
      opts?: { toast?: string; audit?: { role: RoleKey; what: string; target: string; note?: string } }
    ) => {
      setData((prev) => {
        let next = updater(prev);
        if (opts?.audit && opts.audit.what) {
          const entry = {
            who: ROLES[opts.audit.role].displayName,
            what: opts.audit.what,
            target: opts.audit.target,
            note: opts.audit.note ?? '',
            at: Date.now(),
          };
          next = { ...next, audit: [entry, ...next.audit] };
        }
        const saved = persist(next);
        if (opts?.toast) {
          showToast(saved ? opts.toast : 'Trình duyệt chỉ giữ thay đổi trong phiên này.');
        }
        return next;
      });
    },
    [persist, showToast]
  );

  const saveFiles = useCallback(async (files: Array<[string, File]>) => {
    if (!files.length) return;
    const entries = await putFiles(files);
    setMediaURLs((prev) => {
      const next = new Map(prev);
      for (const [k, url] of entries) next.set(k, url);
      return next;
    });
  }, []);

  const artistName = useCallback((t: Track) => data.artists.find((a) => a.id === t.artist)?.name ?? '', [data.artists]);
  const companyName = useCallback((t: Track) => data.companies.find((c) => c.id === t.publisher)?.name ?? '', [data.companies]);
  const visibleLists = useCallback(() => data.lists.filter((l) => !l.removed), [data.lists]);
  const publishedSongs = useCallback(
    () => data.tracks.filter((t) => t.status === 'approved' && t.kind === 'Bài hát').sort((a, b) => b.plays - a.plays),
    [data.tracks]
  );

  const currentProfile = useCallback(
    (roleKey: RoleKey) => {
      const r = ROLES[roleKey] || ROLES.guest;
      const saved = data.accountProfiles?.[roleKey] || {};
      return {
        name: saved.name || (roleKey === 'artist' ? data.artists[0]?.name || r.displayName : r.displayName),
        email: saved.email || r.email || '',
        gender: saved.gender || 'Chưa cập nhật',
        birthDate: saved.birthDate || '',
      };
    },
    [data.accountProfiles, data.artists]
  );

  const effectiveQualityLabel = useCallback(
    (roleKey: RoleKey) => {
      const s = accessSummary(roleKey);
      if (s.roleKey === 'guest') return `Nghe thử ${data.plans[0]?.preview ?? 30} giây`;
      if (data.userSettings?.dataSaver) return 'Chuẩn 128 kbps';
      const pref = data.userSettings?.streamQuality || 'high';
      if (s.effectiveTier === 'free') return 'Chuẩn 128 kbps';
      return pref === 'lossless' ? 'Lossless' : pref === 'normal' ? 'Chuẩn 128 kbps' : 'Cao 320 kbps';
    },
    [data.plans, data.userSettings]
  );

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>, toastMsg = 'Đã lưu cài đặt.') => {
      mutate((prev) => ({ ...prev, userSettings: { ...prev.userSettings, ...patch } }), { toast: toastMsg });
    },
    [mutate]
  );

  const updateAccountProfile = useCallback(
    (role: RoleKey, profile: AccountProfile) => {
      mutate(
        (prev) => ({
          ...prev,
          accountProfiles: { ...prev.accountProfiles, [role]: profile },
          artists:
            role === 'artist' && profile.name
              ? prev.artists.map((a, idx) => (idx === 0 ? { ...a, name: profile.name! } : a))
              : prev.artists,
        }),
        { toast: 'Đã cập nhật thông tin cá nhân.', audit: { role, what: 'Cập nhật hồ sơ', target: profile.name || ROLES[role].displayName } }
      );
    },
    [mutate]
  );

  const toggleFavorite = useCallback(
    (trackId: string, role: RoleKey) => {
      const track = data.tracks.find((t) => t.id === trackId);
      const exists = data.favorites.includes(trackId);
      mutate(
        (prev) => ({
          ...prev,
          favorites: exists ? prev.favorites.filter((id) => id !== trackId) : [...prev.favorites, trackId],
        }),
        {
          toast: exists ? 'Đã bỏ khỏi yêu thích.' : 'Đã thêm vào yêu thích.',
          audit: { role, what: exists ? 'Bỏ thích bài hát' : 'Thích bài hát', target: track?.name || trackId },
        }
      );
    },
    [data.favorites, data.tracks, mutate]
  );

  const createUserPlaylist = useCallback(
    (name: string, access: PlaylistAccess, role: RoleKey) => {
      mutate(
        (prev) => ({
          ...prev,
          userPlaylists: [{ id: 'up_' + Date.now(), name, access, songs: [] }, ...prev.userPlaylists],
        }),
        { toast: 'Đã tạo playlist.', audit: { role, what: 'Tạo playlist', target: name } }
      );
    },
    [mutate]
  );

  const updateUserPlaylist = useCallback(
    (id: string, name: string, access: PlaylistAccess, role: RoleKey) => {
      mutate(
        (prev) => ({
          ...prev,
          userPlaylists: prev.userPlaylists.map((pl) => (pl.id === id ? { ...pl, name, access } : pl)),
        }),
        { toast: 'Đã lưu cài đặt playlist.', audit: { role, what: 'Cập nhật playlist', target: name } }
      );
    },
    [mutate]
  );

  const exportPersonalData = useCallback(
    (role: RoleKey) => {
      const p = currentProfile(role);
      const id = 'EX-' + Math.floor(100 + Math.random() * 899);
      const log = {
        id,
        uidHash: 'Ẩn danh · ' + id.slice(-3),
        playlists: data.userPlaylists.length,
        favorites: data.favorites.length,
        following: 3,
        at: Date.now(),
      };
      const payload = {
        exportId: id,
        profile: { displayName: p.name, role: ROLES[role].label },
        playlists: data.userPlaylists,
        favorites: data.favorites,
        exportedAt: new Date(log.at).toISOString(),
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `GrandSoniq-Data-${id}.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      mutate((prev) => ({ ...prev, exports: [log, ...prev.exports] }), {
        toast: 'Đã tạo bản sao dữ liệu cá nhân.',
        audit: { role, what: 'Xuất dữ liệu cá nhân', target: p.name },
      });
    },
    [currentProfile, data.favorites, data.userPlaylists, mutate]
  );

  const sendFeedback = useCallback(
    (kind: string, title: string, reason: string, role: RoleKey) => {
      const id = 'BC-' + Math.floor(300 + Math.random() * 699);
      mutate(
        (prev) => ({
          ...prev,
          reports: [{ id, kind, name: title, reason, status: 'open' }, ...prev.reports],
        }),
        { toast: 'Đã gửi phản hồi. Cảm ơn bạn!', audit: { role, what: 'Gửi phản hồi', target: title } }
      );
    },
    [mutate]
  );

  const createGenre = useCallback(
    (name: string, role: RoleKey) => {
      const gid = norm(name).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'genre_' + Date.now();
      if (data.genres.some((g) => g.id === gid)) {
        throw new Error('Thể loại này đã tồn tại.');
      }
      mutate((prev) => ({ ...prev, genres: [...prev.genres, { id: gid, name }] }), {
        toast: 'Đã thêm thể loại.',
        audit: { role, what: 'Thêm thể loại', target: name },
      });
    },
    [data.genres, mutate]
  );

  const deleteGenre = useCallback(
    (id: string, role: RoleKey): boolean => {
      const refCount = data.tracks.filter((t) => t.genreId === id).length;
      if (refCount > 0) {
        showToast(`Không thể xóa: còn ${refCount} bài hát thuộc thể loại này.`);
        return false;
      }
      const gName = data.genres.find((g) => g.id === id)?.name || id;
      mutate((prev) => ({ ...prev, genres: prev.genres.filter((g) => g.id !== id) }), {
        toast: 'Đã xóa thể loại.',
        audit: { role, what: 'Xóa thể loại', target: gName },
      });
      return true;
    },
    [data.genres, data.tracks, mutate, showToast]
  );

  const createRoom = useCallback(
    (name: string, songId: string, role: RoleKey) => {
      const song = data.tracks.find((t) => t.id === songId);
      const room: ListeningRoom = {
        id: 'rm_' + Date.now(),
        name,
        host: currentProfile(role).name,
        hostId: 'GS-105',
        members: 1,
        maxMembers: 6,
        track: song?.name || '',
        isPlaying: true,
        active: true,
      };
      mutate((prev) => ({ ...prev, rooms: [room, ...prev.rooms] }), {
        toast: 'Đã tạo phòng nghe chung.',
        audit: { role, what: 'Tạo phòng nghe', target: name },
      });
    },
    [currentProfile, data.tracks, mutate]
  );

  const closeRoom = useCallback(
    (id: string, lockHost: boolean, role: RoleKey) => {
      const rm = data.rooms.find((r) => r.id === id);
      if (!rm) return;
      mutate(
        (prev) => ({
          ...prev,
          rooms: prev.rooms.map((r) => (r.id === id ? { ...r, active: false, isPlaying: false } : r)),
          users: lockHost
            ? prev.users.map((u) =>
                u.id === rm.hostId ? { ...u, locked: true, note: 'Vi phạm quy định phòng nghe ' + rm.name } : u
              )
            : prev.users,
        }),
        {
          toast: lockHost ? 'Đã đóng phòng và tạm khóa chủ phòng.' : 'Đã đóng phòng nghe chung.',
          audit: { role, what: lockHost ? 'Đóng phòng & khóa chủ phòng' : 'Đóng phòng nghe', target: rm.name },
        }
      );
    },
    [data.rooms, mutate]
  );

  const createBanner = useCallback(
    (title: string, subtitle: string, targetType: BannerTargetType, attachment: string, role: RoleKey) => {
      const banner: HomeBanner = {
        id: 'bn_' + Date.now(),
        title,
        subtitle,
        targetType,
        targetId: '',
        active: true,
        hasAttachment: !!attachment,
        attachmentName: attachment,
      };
      mutate((prev) => ({ ...prev, banners: [banner, ...prev.banners] }), {
        toast: 'Đã tạo banner.',
        audit: { role, what: 'Tạo banner', target: title },
      });
    },
    [mutate]
  );

  const toggleBanner = useCallback(
    (id: string, role: RoleKey) => {
      const b = data.banners.find((x) => x.id === id);
      if (!b) return;
      mutate(
        (prev) => ({
          ...prev,
          banners: prev.banners.map((x) => (x.id === id ? { ...x, active: !x.active } : x)),
        }),
        { toast: 'Đã cập nhật hiển thị banner.', audit: { role, what: 'Cập nhật banner', target: b.title } }
      );
    },
    [data.banners, mutate]
  );

  const deleteBanner = useCallback(
    (id: string, role: RoleKey) => {
      const b = data.banners.find((x) => x.id === id);
      mutate((prev) => ({ ...prev, banners: prev.banners.filter((x) => x.id !== id) }), {
        toast: 'Đã xóa banner.',
        audit: { role, what: 'Xóa banner', target: b?.title || id },
      });
    },
    [data.banners, mutate]
  );

  const submitArtistReport = useCallback(
    (songId: string, reason: string, role: RoleKey) => {
      const song = data.tracks.find((t) => t.id === songId);
      const rep = {
        id: 'YC-' + Math.floor(100 + Math.random() * 899),
        songId,
        songTitle: song?.name || '',
        publisherId: 'p0',
        artistId: 'a0',
        reason,
        status: 'open' as const,
        reply: '',
        at: Date.now(),
      };
      mutate((prev) => ({ ...prev, artistReports: [rep, ...prev.artistReports] }), {
        toast: 'Đã gửi yêu cầu chỉnh sửa.',
        audit: { role, what: 'Gửi yêu cầu chỉnh sửa', target: rep.songTitle, note: reason },
      });
    },
    [data.tracks, mutate]
  );

  const resolveArtistReport = useCallback(
    (id: string, reply: string, role: RoleKey) => {
      const rep = data.artistReports.find((r) => r.id === id);
      if (!rep) return;
      mutate(
        (prev) => ({
          ...prev,
          artistReports: prev.artistReports.map((r) => (r.id === id ? { ...r, reply, status: 'resolved' } : r)),
        }),
        {
          toast: 'Đã phản hồi yêu cầu chỉnh sửa.',
          audit: { role, what: 'Phản hồi yêu cầu sửa', target: rep.songTitle, note: reply },
        }
      );
    },
    [data.artistReports, mutate]
  );

  const markNotificationsSeen = useCallback(() => {
    mutate((prev) => ({ ...prev, seen: Date.now() }));
  }, [mutate]);

  const resetDemo = useCallback(() => {
    const fresh = initialData();
    persist(fresh);
    setData(fresh);
    showToast('Đã đặt lại dữ liệu demo mặc định.');
  }, [persist, showToast]);

  const value = useMemo<DemoStoreContextValue>(
    () => ({
      data,
      mediaURLs,
      toastMessage,
      showToast,
      artistName,
      companyName,
      visibleLists,
      publishedSongs,
      currentProfile,
      effectiveQualityLabel,
      saveFiles,
      mutate,
      updateSettings,
      updateAccountProfile,
      toggleFavorite,
      createUserPlaylist,
      updateUserPlaylist,
      exportPersonalData,
      sendFeedback,
      createGenre,
      deleteGenre,
      createRoom,
      closeRoom,
      createBanner,
      toggleBanner,
      deleteBanner,
      submitArtistReport,
      resolveArtistReport,
      markNotificationsSeen,
      resetDemo,
    }),
    [
      data,
      mediaURLs,
      toastMessage,
      showToast,
      artistName,
      companyName,
      visibleLists,
      publishedSongs,
      currentProfile,
      effectiveQualityLabel,
      saveFiles,
      mutate,
      updateSettings,
      updateAccountProfile,
      toggleFavorite,
      createUserPlaylist,
      updateUserPlaylist,
      exportPersonalData,
      sendFeedback,
      createGenre,
      deleteGenre,
      createRoom,
      closeRoom,
      createBanner,
      toggleBanner,
      deleteBanner,
      submitArtistReport,
      resolveArtistReport,
      markNotificationsSeen,
      resetDemo,
    ]
  );

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>;
}

export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) throw new Error('useDemoStore must be used inside DemoStoreProvider');
  return ctx;
}
