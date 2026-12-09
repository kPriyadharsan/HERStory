import { cn } from '../../../utils/cn.js';

/**
 * Clickable brand wordmark for the PersistentHeader left slot.
 * Stays permanently in brand yellow and navigates back to Hero Overview.
 */
export function BrandWordmark({
  label = 'OURSTORY',
  onClick,
  isActive = false,
  className = '',
}) {
  const displayLabel = typeof label === 'string' && label.trim() ? label.trim() : 'OURSTORY';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      aria-label={`${displayLabel} — Overview`}
      style={{
        color: 'var(--exp-accent, #F5E027)',
      }}
      className={cn(
        'inline-flex items-center shrink-0 py-1 px-1 -ml-1',
        'font-display text-[19px] sm:text-[21px] uppercase tracking-[0.04em] leading-none',
        'hover:opacity-85 transition-opacity duration-200 cursor-pointer select-none',
        'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]',
        className
      )}
    >
      <span>{displayLabel}</span>
    </button>
  );
}

export default BrandWordmark;
