import { createContext, useContext } from 'react';
import type {
  AccountProfile,
  BannerTargetType,
  DemoState,
  EditorialList,
  PlaylistAccess,
  RoleKey,
  Track,
  UserSettings,
} from '@/lib/types';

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

export const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

export function useDemoStore(): DemoStoreContextValue {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) throw new Error('useDemoStore must be used inside DemoStoreProvider');
  return ctx;
}
