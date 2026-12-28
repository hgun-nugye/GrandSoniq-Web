import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { accessSummary, ROLES } from '@/auth/permissions';
import { norm, STORE_KEY } from '@/lib/format';
import { loadStoredAssets, putFiles } from '@/lib/mediaDb';
import { DEFAULT_SETTINGS, initialData } from '@/lib/seedData';
import type {
  AccountProfile,
  BannerTargetType,
  DemoState,
  HomeBanner,
  ListeningRoom,
  PlaylistAccess,
  RoleKey,
  Track,
  UserSettings,
} from '@/lib/types';
import { DemoStoreContext, type DemoStoreContextValue } from '@/lib/useDemoStore';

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
