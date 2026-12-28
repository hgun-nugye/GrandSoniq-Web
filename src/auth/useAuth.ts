import { createContext, useContext } from 'react';
import type { PageKey, RoleKey } from '@/lib/types';

export interface AuthContextValue {
  mode: 'intro' | 'console';
  role: RoleKey;
  page: PageKey;
  period: 7 | 28 | 90;
  filter: string;
  query: string;
  curationTab: 'lists' | 'ranking';
  drawerOpen: boolean;
  accessModalOpen: boolean;
  accessSelectedRole: RoleKey | undefined;
  canBack: boolean;
  canForward: boolean;
  setPeriod: (p: 7 | 28 | 90) => void;
  setFilter: (f: string) => void;
  setQuery: (q: string) => void;
  setCurationTab: (tab: 'lists' | 'ranking') => void;
  setDrawerOpen: (open: boolean) => void;
  openAccessModal: (selected?: RoleKey) => void;
  closeAccessModal: () => void;
  navigate: (nextPage: PageKey, nextRole?: RoleKey, fromHistory?: boolean) => void;
  goIntro: () => void;
  travel: (delta: -1 | 1) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
