import { cn } from '../../../utils/cn.js';

export function MusicPlayerControl({
  audioState,
  soundOnLabel = 'SOUND ON',
  soundOffLabel = 'SOUND OFF',
  accentColor = '#F5E027',
  compact = false,
  className = '',
}) {
  if (!audioState?.isEnabled) {
    return null;
  }

  const { hasSource, isPlaying, trackTitle, audioError, togglePlay } = audioState;
  const label = !hasSource
    ? 'NO AUDIO'
    : isPlaying
      ? soundOnLabel || 'SOUND ON'
      : soundOffLabel || 'SOUND OFF';

  return (
    <button
      type="button"
      onClick={() => {
        if (hasSource) {
          togglePlay?.();
        }
      }}
      disabled={!hasSource}
      title={
        audioError
          ? audioError
          : hasSource
            ? `${trackTitle} · Click to ${isPlaying ? 'pause' : 'play'}`
            : 'Upload or link an audio track in configuration'
      }
      aria-pressed={isPlaying}
      aria-label={hasSource ? `${label}: ${trackTitle}` : 'Audio not configured'}
      style={{
        borderColor: isPlaying
          ? accentColor
          : 'var(--color-border-subtle, rgba(255, 255, 255, 0.10))',
        color: isPlaying ? accentColor : 'var(--exp-text-primary, #F5F3EE)',
      }}
      className={cn(
        'inline-flex items-center gap-2 border px-2.5 py-1.5',
        'font-ui text-[10px] uppercase tracking-[0.18em] whitespace-nowrap',
        'transition-colors duration-200 cursor-pointer select-none',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        !isPlaying && hasSource && 'hover:border-[var(--exp-accent,#F5E027)] hover:text-[var(--exp-accent,#F5E027)]',
        className
      )}
    >
      <span aria-hidden="true" className="inline-flex items-end gap-[2px] h-2.5">
        <span
          className={cn(
            'w-[2px] bg-current transition-all duration-300',
            isPlaying ? 'h-2.5 animate-pulse' : 'h-1 opacity-55'
          )}
        />
        <span
          className={cn(
            'w-[2px] bg-current transition-all duration-300',
            isPlaying ? 'h-1.5 animate-pulse' : 'h-2 opacity-55'
          )}
        />
        <span
          className={cn(
            'w-[2px] bg-current transition-all duration-300',
            isPlaying ? 'h-2 animate-pulse' : 'h-1.5 opacity-55'
          )}
        />
      </span>
      {!compact ? <span>{label}</span> : null}
    </button>
  );
}

export default MusicPlayerControl;
