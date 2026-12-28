import { createContext, useContext } from 'react';
import type { RoleKey, Track } from '@/lib/types';

export interface AudioContextValue {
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

export const AudioEngineContext = createContext<AudioContextValue | null>(null);

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioEngineContext);
  if (!ctx) throw new Error('useAudio must be used inside AudioProvider');
  return ctx;
}
