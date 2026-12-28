import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getTrackAudioSource } from '@/lib/mediaDb';
import { useDemoStore } from '@/lib/demoStore';
import type { RoleKey, Track } from '@/lib/types';

export function isPlayable(t: Track | undefined): t is Track {
  return !!t && t.kind === 'Bài hát' && t.status !== 'removed';
}

export interface AudioContextValue {
  // Intro sample player
  introSongId: string;
  introPlaying: boolean;
  introCurrentTime: number;
  introDuration: number;
  introQueue: string[];
  introContext: string;
  toggleSample: (id?: string, restart?: boolean) => Promise<void>;
  startIntroQueue: (context: string, songs: Track[], startId: string) => void;
  stepSample: (offset: number) => void;
  seekSample: (seconds: number) => void;
  closeSample: () => void;

  // Console mini player
  currentSongId: string;
  playerPlaying: boolean;
  playerCurrentTime: number;
  playerDuration: number;
  playerVolume: number;
  playerMuted: boolean;
  playerLoop: boolean;
  vinylMode: boolean;
  toggleVinylMode: () => void;
  playTrack: (id: string, role: RoleKey) => Promise<void>;
  stepTrack: (offset: number, role: RoleKey) => void;
  seekTrack: (fraction: number, track: Track | undefined) => void;
  setPlayerVolume: (volume: number) => void;
  togglePlayerMute: () => void;
  togglePlayerLoop: () => void;
  stopPlayer: () => void;
  stopIntro: () => void;
  pausePlayer: () => void;
  pauseIntro: () => void;
}

const AudioEngineContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const { data, mediaURLs, publishedSongs, showToast } = useDemoStore();

  const introAudioRef = useRef<HTMLAudioElement | null>(null);
  const playerAudioRef = useRef<HTMLAudioElement | null>(null);

  if (!introAudioRef.current) introAudioRef.current = new Audio();
  if (!playerAudioRef.current) {
    playerAudioRef.current = new Audio();
    playerAudioRef.current.volume = 0.85;
  }

  // Intro state
  const [introSongId, setIntroSongId] = useState('');
  const [introPlaying, setIntroPlaying] = useState(false);
  const [introCurrentTime, setIntroCurrentTime] = useState(0);
  const [introDuration, setIntroDuration] = useState(24);
  const [introQueue, setIntroQueue] = useState<string[]>([]);
  const [introContext, setIntroContext] = useState('');

  // Console player state
  const [currentSongId, setCurrentSongId] = useState('');
  const [playerPlaying, setPlayerPlaying] = useState(false);
  const [playerCurrentTime, setPlayerCurrentTime] = useState(0);
  const [playerDuration, setPlayerDuration] = useState(24);
  const [playerVolume, setPlayerVolumeState] = useState(85);
  const [playerMuted, setPlayerMuted] = useState(false);
  const [playerLoop, setPlayerLoop] = useState(false);
  const [vinylMode, setVinylMode] = useState(true);

  const introStateRef = useRef({ introSongId, introQueue, introContext });
  introStateRef.current = { introSongId, introQueue, introContext };

  const playerStateRef = useRef({ currentSongId, playerLoop });
  playerStateRef.current = { currentSongId, playerLoop };

  const roleTracks = useCallback(
    (role: RoleKey) =>
      data.tracks.filter((t) => (role === 'artist' ? t.artist === 'a0' : role === 'publisher' ? t.publisher === 'p0' : true)),
    [data.tracks]
  );

  const toggleSample = useCallback(
    async (id?: string, restart = false) => {
      const audio = introAudioRef.current!;
      const targetId = id || introStateRef.current.introSongId;
      const item = publishedSongs().find((t) => t.id === targetId);
      if (!item) return;

      if (introStateRef.current.introSongId === targetId && !restart && !audio.paused) {
        audio.pause();
        return;
      }
      const src = getTrackAudioSource(item, mediaURLs);
      if (!src) {
        showToast('Chưa tìm thấy tệp âm thanh trên thiết bị này.');
        return;
      }
      if (introStateRef.current.introSongId !== targetId || audio.src !== src || restart) {
        setIntroSongId(targetId);
        audio.src = src;
        setIntroCurrentTime(0);
        setIntroDuration(item.duration || 24);
      }
      try {
        await audio.play();
      } catch (err) {
        if ((err as DOMException)?.name !== 'AbortError') {
          showToast('Chưa phát được đoạn nhạc thử.');
        }
      }
    },
    [mediaURLs, publishedSongs, showToast]
  );

  const startIntroQueue = useCallback(
    (context: string, songs: Track[], startId: string) => {
      if (!songs.length) return;
      const change = context !== introStateRef.current.introContext;
      setIntroQueue(songs.map((t) => t.id));
      setIntroContext(context);
      void toggleSample(startId, change);
    },
    [toggleSample]
  );

  const stepSample = useCallback(
    (offset: number) => {
      const { introQueue: q, introSongId: sId } = introStateRef.current;
      const idx = q.indexOf(sId);
      if (idx !== -1) {
        void toggleSample(q[(idx + offset + q.length) % q.length], true);
      }
    },
    [toggleSample]
  );

  const seekSample = useCallback((seconds: number) => {
    const audio = introAudioRef.current!;
    audio.currentTime = seconds;
    setIntroCurrentTime(seconds);
  }, []);

  const closeSample = useCallback(() => {
    const audio = introAudioRef.current!;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    setIntroSongId('');
    setIntroQueue([]);
    setIntroContext('');
    setIntroPlaying(false);
    setIntroCurrentTime(0);
  }, []);

  const playTrack = useCallback(
    async (id: string, role: RoleKey) => {
      if (role === 'admin' || role === 'locked') {
        showToast(role === 'admin' ? 'Tài khoản quản trị không dùng trình phát nhạc.' : 'Tài khoản đang bị tạm khóa.');
        return;
      }
      const audio = playerAudioRef.current!;
      const item = roleTracks(role).find((t) => t.id === id);
      if (!isPlayable(item)) return;

      if (playerStateRef.current.currentSongId === id && !audio.paused) {
        audio.pause();
        return;
      }
      const src = getTrackAudioSource(item, mediaURLs);
      if (!src) {
        showToast('Tệp chưa có trên thiết bị này.');
        return;
      }
      if (playerStateRef.current.currentSongId !== id || audio.src !== src) {
        setCurrentSongId(id);
        audio.src = src;
        setPlayerCurrentTime(0);
        setPlayerDuration(item.duration || 24);
      }
      try {
        await audio.play();
      } catch (err) {
        if ((err as DOMException)?.name !== 'AbortError') {
          showToast('Trình duyệt chưa phát được bản ghi này.');
        }
      }
    },
    [mediaURLs, roleTracks, showToast]
  );

  const stepTrack = useCallback(
    (offset: number, role: RoleKey) => {
      const list = roleTracks(role).filter(
        (t) => isPlayable(t) && (t.status === 'approved' || t.id === playerStateRef.current.currentSongId)
      );
      if (!list.length) return;
      const curIdx = list.findIndex((t) => t.id === playerStateRef.current.currentSongId);
      const activeIdx = curIdx >= 0 ? curIdx : 0;
      const audio = playerAudioRef.current!;
      if (list.length === 1 && playerStateRef.current.currentSongId === list[0].id) {
        audio.currentTime = 0;
        if (!audio.paused) return;
      }
      void playTrack(list[(activeIdx + offset + list.length) % list.length].id, role);
    },
    [playTrack, roleTracks]
  );

  const seekTrack = useCallback(
    (fraction: number, track: Track | undefined) => {
      if (!track) return;
      const audio = playerAudioRef.current!;
      const src = getTrackAudioSource(track, mediaURLs);
      if (!src) {
        showToast('Chưa tìm thấy bản thu trên thiết bị.');
        return;
      }
      if (playerStateRef.current.currentSongId !== track.id || audio.src !== src) {
        setCurrentSongId(track.id);
        audio.src = src;
      }
      const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : track.duration || 24;
      audio.currentTime = fraction * dur;
      setPlayerCurrentTime(audio.currentTime);
    },
    [mediaURLs, showToast]
  );

  const setPlayerVolume = useCallback((vol: number) => {
    const audio = playerAudioRef.current!;
    const clamped = Math.max(0, Math.min(100, Math.round(vol)));
    audio.muted = false;
    audio.volume = clamped / 100;
    setPlayerMuted(false);
    setPlayerVolumeState(clamped);
  }, []);

  const togglePlayerMute = useCallback(() => {
    const audio = playerAudioRef.current!;
    if (playerVolume === 0) {
      audio.volume = 0.7;
      audio.muted = false;
      setPlayerVolumeState(70);
      setPlayerMuted(false);
    } else {
      const next = !audio.muted;
      audio.muted = next;
      setPlayerMuted(next);
    }
  }, [playerVolume]);

  const togglePlayerLoop = useCallback(() => {
    const audio = playerAudioRef.current!;
    const next = !audio.loop;
    audio.loop = next;
    setPlayerLoop(next);
  }, []);

  const toggleVinylMode = useCallback(() => {
    setVinylMode((prev) => {
      const next = !prev;
      showToast(next ? 'Đã bật chế độ đĩa quay.' : 'Đã tắt chế độ đĩa quay.');
      return next;
    });
  }, [showToast]);

  const stopPlayer = useCallback(() => {
    const audio = playerAudioRef.current!;
    audio.pause();
    audio.removeAttribute('src');
    setCurrentSongId('');
    setPlayerPlaying(false);
    setPlayerCurrentTime(0);
  }, []);

  const stopIntro = useCallback(() => {
    const audio = introAudioRef.current!;
    audio.pause();
    audio.removeAttribute('src');
    setIntroSongId('');
    setIntroPlaying(false);
    setIntroCurrentTime(0);
  }, []);

  const pausePlayer = useCallback(() => playerAudioRef.current?.pause(), []);
  const pauseIntro = useCallback(() => introAudioRef.current?.pause(), []);

  useEffect(() => {
    const ia = introAudioRef.current!;
    const onPlay = () => setIntroPlaying(true);
    const onPause = () => setIntroPlaying(false);
    const onTime = () => setIntroCurrentTime(ia.currentTime);
    const onMeta = () => {
      if (Number.isFinite(ia.duration) && ia.duration > 0) setIntroDuration(ia.duration);
    };
    const onEnded = () => {
      setIntroPlaying(false);
      const { introQueue: q, introSongId: sId } = introStateRef.current;
      const idx = q.indexOf(sId);
      if (idx !== -1 && idx < q.length - 1) {
        stepSample(1);
      }
    };
    ia.addEventListener('play', onPlay);
    ia.addEventListener('pause', onPause);
    ia.addEventListener('timeupdate', onTime);
    ia.addEventListener('loadedmetadata', onMeta);
    ia.addEventListener('ended', onEnded);
    return () => {
      ia.removeEventListener('play', onPlay);
      ia.removeEventListener('pause', onPause);
      ia.removeEventListener('timeupdate', onTime);
      ia.removeEventListener('loadedmetadata', onMeta);
      ia.removeEventListener('ended', onEnded);
    };
  }, [stepSample]);

  useEffect(() => {
    const pa = playerAudioRef.current!;
    const onPlay = () => setPlayerPlaying(true);
    const onPause = () => setPlayerPlaying(false);
    const onTime = () => setPlayerCurrentTime(pa.currentTime);
    const onMeta = () => {
      if (Number.isFinite(pa.duration) && pa.duration > 0) setPlayerDuration(pa.duration);
    };
    const onEnded = () => {
      setPlayerPlaying(false);
    };
    pa.addEventListener('play', onPlay);
    pa.addEventListener('pause', onPause);
    pa.addEventListener('timeupdate', onTime);
    pa.addEventListener('loadedmetadata', onMeta);
    pa.addEventListener('ended', onEnded);
    return () => {
      pa.removeEventListener('play', onPlay);
      pa.removeEventListener('pause', onPause);
      pa.removeEventListener('timeupdate', onTime);
      pa.removeEventListener('loadedmetadata', onMeta);
      pa.removeEventListener('ended', onEnded);
    };
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({
      introSongId,
      introPlaying,
      introCurrentTime,
      introDuration,
      introQueue,
      introContext,
      toggleSample,
      startIntroQueue,
      stepSample,
      seekSample,
      closeSample,
      currentSongId,
      playerPlaying,
      playerCurrentTime,
      playerDuration,
      playerVolume,
      playerMuted,
      playerLoop,
      vinylMode,
      toggleVinylMode,
      playTrack,
      stepTrack,
      seekTrack,
      setPlayerVolume,
      togglePlayerMute,
      togglePlayerLoop,
      stopPlayer,
      stopIntro,
      pausePlayer,
      pauseIntro,
    }),
    [
      introSongId,
      introPlaying,
      introCurrentTime,
      introDuration,
      introQueue,
      introContext,
      toggleSample,
      startIntroQueue,
      stepSample,
      seekSample,
      closeSample,
      currentSongId,
      playerPlaying,
      playerCurrentTime,
      playerDuration,
      playerVolume,
      playerMuted,
      playerLoop,
      vinylMode,
      toggleVinylMode,
      playTrack,
      stepTrack,
      seekTrack,
      setPlayerVolume,
      togglePlayerMute,
      togglePlayerLoop,
      stopPlayer,
      stopIntro,
      pausePlayer,
      pauseIntro,
    ]
  );

  return <AudioEngineContext.Provider value={value}>{children}</AudioEngineContext.Provider>;
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioEngineContext);
  if (!ctx) throw new Error('useAudio must be used inside AudioProvider');
  return ctx;
}
