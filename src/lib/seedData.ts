import { DAY_MS, norm } from '@/lib/format';
import type {
  AdminRole,
  Artist,
  Company,
  DemoState,
  EditorialList,
  Genre,
  HomeBanner,
  ListeningRoom,
  OrderRecord,
  ReportRecord,
  Track,
  UserRecord,
  UserSettings,
} from '@/lib/types';

export const DEFAULT_SETTINGS: UserSettings = {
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
