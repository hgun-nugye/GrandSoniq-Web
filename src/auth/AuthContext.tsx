import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { allowedPagesForRole, isRoleKey, PAGES, ROLES } from '@/auth/permissions';
import { useAudio } from '@/lib/audioContext';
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

const AuthContext = createContext<AuthContextValue | null>(null);

function parseHash(): { mode: 'intro' | 'console'; role: RoleKey; page: PageKey } {
  const [rawRole, rawPage] = window.location.hash.slice(1).split('/');
  if (!isRoleKey(rawRole)) {
    return { mode: 'intro', role: 'admin', page: 'home' };
  }
  const allowed = allowedPagesForRole(rawRole);
  const pageCandidate = rawPage as PageKey | undefined;
  const page: PageKey = pageCandidate && allowed.includes(pageCandidate) ? pageCandidate : 'home';
  return { mode: 'console', role: rawRole, page };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { stopIntro, stopPlayer, pauseIntro } = useAudio();
  const initial = useMemo(parseHash, []);

  const [mode, setMode] = useState<'intro' | 'console'>(initial.mode);
  const [role, setRole] = useState<RoleKey>(initial.role);
  const [page, setPage] = useState<PageKey>(initial.page);
  const [period, setPeriod] = useState<7 | 28 | 90>(28);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [curationTab, setCurationTab] = useState<'lists' | 'ranking'>('lists');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [accessSelectedRole, setAccessSelectedRole] = useState<RoleKey | undefined>(undefined);

  const routeStepsRef = useRef<{ pages: string[]; at: number }>({ pages: [], at: -1 });
  const [, bumpHistory] = useState(0);

  const recordHash = useCallback((hash: string, fromHistory: boolean) => {
    const steps = routeStepsRef.current;
    const stateIdx = (window.history.state as { gsPage?: number } | null)?.gsPage;
    if (fromHistory && typeof stateIdx === 'number' && steps.pages[stateIdx] === hash) {
      steps.at = stateIdx;
    } else if (hash !== steps.pages[steps.at]) {
      steps.pages.splice(++steps.at, Infinity, hash);
    }
    const state = { gsPage: steps.at };
    if (window.location.hash !== hash) {
      window.history.pushState(state, '', hash);
    } else {
      window.history.replaceState(state, '', hash);
    }
    bumpHistory((x) => x + 1);
  }, []);

  const navigate = useCallback(
    (nextPage: PageKey, nextRole?: RoleKey, fromHistory = false) => {
      const targetRole = nextRole && isRoleKey(nextRole) ? nextRole : role;
      const allowed = allowedPagesForRole(targetRole);
      const safePage: PageKey = allowed.includes(nextPage) ? nextPage : 'home';

      if (mode === 'intro') {
        routeStepsRef.current = { pages: [], at: -1 };
      }
      stopIntro();
      if (targetRole !== role) {
        stopPlayer();
      }
      setAccessModalOpen(false);
      setDrawerOpen(false);
      setMode('console');
      setRole(targetRole);
      setPage(safePage);
      setQuery('');
      setFilter('all');
      setCurationTab('lists');
      recordHash(`#${targetRole}/${safePage}`, fromHistory);
      window.scrollTo(0, 0);
    },
    [mode, recordHash, role, stopIntro, stopPlayer]
  );

  const goIntro = useCallback(() => {
    stopPlayer();
    stopIntro();
    setDrawerOpen(false);
    setAccessModalOpen(false);
    setMode('intro');
    if (window.location.hash !== '#index') {
      window.history.pushState(null, '', '#index');
    }
    window.scrollTo(0, 0);
  }, [stopIntro, stopPlayer]);

  const travel = useCallback((delta: -1 | 1) => {
    const steps = routeStepsRef.current;
    const nextIdx = steps.at + delta;
    if (nextIdx >= 0 && nextIdx < steps.pages.length) {
      window.history.go(delta);
    }
  }, []);

  const openAccessModal = useCallback(
    (selected?: RoleKey) => {
      pauseIntro();
      setAccessSelectedRole(selected || role);
      setAccessModalOpen(true);
    },
    [pauseIntro, role]
  );

  const closeAccessModal = useCallback(() => {
    setAccessModalOpen(false);
  }, []);

  // Sync body classes for CSS themes & mobile drawer
  useEffect(() => {
    document.body.classList.toggle('console-mode', mode === 'console');
  }, [mode]);

  useEffect(() => {
    document.body.classList.toggle('drawer', drawerOpen && mode === 'console');
  }, [drawerOpen, mode]);

  // Sync document title
  useEffect(() => {
    if (mode === 'intro') {
      document.title = 'GrandSoniq — Khám phá âm nhạc';
    } else if (role === 'locked' && page !== 'settings') {
      document.title = 'Tài khoản bị khóa — GrandSoniq';
    } else {
      document.title = `${ROLES[role].label} · ${PAGES[page]?.[0] || 'Tổng quan'} — GrandSoniq`;
    }
  }, [mode, page, role]);

  // Record initial console hash
  useEffect(() => {
    if (initial.mode === 'console') {
      recordHash(`#${initial.role}/${initial.page}`, true);
    }
  }, [initial.mode, initial.page, initial.role, recordHash]);

  // Handle browser back/forward
  useEffect(() => {
    const onHash = () => {
      const parsed = parseHash();
      if (parsed.mode === 'intro') {
        stopPlayer();
        stopIntro();
        setDrawerOpen(false);
        setAccessModalOpen(false);
        setMode('intro');
      } else {
        stopIntro();
        setAccessModalOpen(false);
        setDrawerOpen(false);
        setMode('console');
        setRole((prevRole) => {
          if (prevRole !== parsed.role) stopPlayer();
          return parsed.role;
        });
        setPage(parsed.page);
        recordHash(`#${parsed.role}/${parsed.page}`, true);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [recordHash, stopIntro, stopPlayer]);

  const canBack = routeStepsRef.current.at > 0;
  const canForward = routeStepsRef.current.at < routeStepsRef.current.pages.length - 1;

  const value = useMemo<AuthContextValue>(
    () => ({
      mode,
      role,
      page,
      period,
      filter,
      query,
      curationTab,
      drawerOpen,
      accessModalOpen,
      accessSelectedRole,
      canBack,
      canForward,
      setPeriod,
      setFilter,
      setQuery,
      setCurationTab,
      setDrawerOpen,
      openAccessModal,
      closeAccessModal,
      navigate,
      goIntro,
      travel,
    }),
    [
      mode,
      role,
      page,
      period,
      filter,
      query,
      curationTab,
      drawerOpen,
      accessModalOpen,
      accessSelectedRole,
      canBack,
      canForward,
      openAccessModal,
      closeAccessModal,
      navigate,
      goIntro,
      travel,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
