import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { resolveMediaAsset } from '../features/media/mediaUtils.js';

/**
 * Persistent background audio controller preserving playback state across chapter transitions.
 * Never assumes browser autoplay-with-sound succeeds; requires or gracefully falls back on user gesture.
 */
export function useAudioPlayer(audioConfig, assetRegistry = {}) {
  const resolvedAudio = useMemo(
    () => resolveMediaAsset(audioConfig, assetRegistry),
    [audioConfig, assetRegistry]
  );

  const isEnabled = Boolean(audioConfig?.enabled);
  const hasSource = Boolean(isEnabled && resolvedAudio?.resolved && resolvedAudio?.url);
  const sourceUrl = hasSource ? resolvedAudio.url : '';
  const targetVolume =
    typeof audioConfig?.volume === 'number' && Number.isFinite(audioConfig.volume)
      ? Math.max(0, Math.min(1, audioConfig.volume))
      : 0.65;
  const shouldLoop = audioConfig?.loop !== false;

  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [audioError, setAudioError] = useState('');

  // Manage Audio instance lifecycle keyed only on sourceUrl so chapter navigation never interrupts audio
  useEffect(() => {
    if (typeof window === 'undefined' || !sourceUrl) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlaying(false);
      setAutoplayBlocked(false);
      setAudioError('');
      return undefined;
    }

    const audio = new window.Audio();
    if (sourceUrl.startsWith('http') && sourceUrl.includes('/media/')) {
      audio.crossOrigin = 'use-credentials';
    }
    audio.src = sourceUrl;
    audio.loop = shouldLoop;
    audio.volume = targetVolume;
    audio.preload = 'metadata';
    audioRef.current = audio;
    setAudioError('');

    const handlePlay = () => {
      setIsPlaying(true);
      setAutoplayBlocked(false);
    };
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      if (!audio.loop) {
        setIsPlaying(false);
      }
    };
    const handleError = () => {
      setIsPlaying(false);
      setAudioError('Unable to load audio source.');
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.pause();
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
    };
  }, [sourceUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = targetVolume;
    audioRef.current.loop = shouldLoop;
  }, [shouldLoop, targetVolume]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !hasSource) return false;
    try {
      await audio.play();
      setIsPlaying(true);
      setAutoplayBlocked(false);
      setAudioError('');
      return true;
    } catch (err) {
      setIsPlaying(false);
      if (err?.name === 'NotAllowedError') {
        setAutoplayBlocked(true);
      } else {
        setAudioError(err?.message || 'Audio playback blocked.');
      }
      return false;
    }
  }, [hasSource]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
  }, []);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      pause();
      return false;
    }
    return play();
  }, [isPlaying, pause, play]);

  return {
    isEnabled,
    hasSource,
    sourceUrl,
    trackTitle: audioConfig?.title || 'Ambient Score',
    isPlaying,
    autoplayBlocked,
    audioError,
    play,
    pause,
    togglePlay,
  };
}

export default useAudioPlayer;
