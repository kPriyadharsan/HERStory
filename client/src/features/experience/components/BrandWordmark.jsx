import { cn } from '../../../utils/cn.js';

/**
 * Clickable brand wordmark for the PersistentHeader left slot.
 * Navigates back to the Hero Overview when clicked.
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
        color: isActive
          ? 'var(--exp-accent, #F5E027)'
          : 'var(--exp-text-primary, #F5F3EE)',
      }}
      className={cn(
        'group relative inline-flex items-center gap-2 shrink-0 py-1 px-1 -ml-1',
        'font-display text-lg sm:text-xl uppercase tracking-[0.16em] leading-none',
        'transition-colors duration-200 cursor-pointer select-none',
        'focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent,#F5E027)]',
        className
      )}
    >
      <span className="transition-colors duration-200 group-hover:text-[var(--exp-accent,#F5E027)]">
        {displayLabel}
      </span>
      <span
        aria-hidden="true"
        style={{
          backgroundColor: 'var(--exp-accent, #F5E027)',
        }}
        className={cn(
          'w-1.5 h-1.5 rounded-full transition-all duration-300',
          isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-50 group-hover:opacity-60 group-hover:scale-75'
        )}
      />
    </button>
  );
}

export default BrandWordmark;
