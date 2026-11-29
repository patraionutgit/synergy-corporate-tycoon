import { memo, useEffect, type CSSProperties, type ReactNode } from 'react';
import { CloseIcon } from '../../assets/icons';
import { t } from '../../content/strings/i18n';
import { useGameStore } from '../../store/gameStore';

/**
 * Level-up celebration: wraps a card; when `trigger` changes the card jumps
 * and flashes, golden rays spin behind it, sparks fly out and "LEVEL N!" pops up.
 */
export function LevelUpBurst({ trigger, text, children }: { trigger: number; text: string; children: ReactNode }) {
  const sparks = ['#F6C343', '#7BD650', '#4AA8F0', '#E58FA6', '#FFFFFF', '#F6C343', '#9E7BEA', '#7FD3F2', '#F6C343', '#FFFFFF', '#7BD650', '#E0402E'];
  return (
    <div className="levelup-wrap">
      {trigger > 0 && <span key={`r${trigger}`} className="levelup-rays" aria-hidden="true" />}
      <div key={`c${trigger}`} className={trigger > 0 ? 'levelup-card' : undefined} style={{ position: 'relative', zIndex: 1 }}>
        {children}
      </div>
      {trigger > 0 &&
        sparks.map((c, i) => (
          <span
            key={`s${trigger}-${i}`}
            className="levelup-spark"
            aria-hidden="true"
            style={{ background: c, ['--a' as string]: `${i * 30 + 8}deg`, ['--d' as string]: `${70 + (i % 3) * 22}px` }}
          />
        ))}
      {trigger > 0 && (
        <span key={`t${trigger}`} className="levelup-text ol" role="status">
          {text}
        </span>
      )}
    </div>
  );
}

export function OutlinedText({
  children,
  size = 16,
  color,
  small,
  className = '',
  style,
}: {
  children: ReactNode;
  size?: number;
  color?: string;
  small?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={`ol ${small ? 'ol-sm' : ''} ${className}`} style={{ fontSize: size, color, ...style }}>
      {children}
    </span>
  );
}

type Tone = 'green' | 'blue' | 'gold' | 'red' | 'grey' | 'dark' | 'pink' | 'purple';

export function ChunkyButton({
  tone = 'green',
  children,
  onClick,
  disabled,
  className = '',
  style,
  ariaLabel,
  size = 17,
}: {
  tone?: Tone;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      className={`chunky ol ${tone} ${className}`}
      style={{ fontSize: size, ...style }}
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled || undefined}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

export function CurrencyPill({
  icon,
  value,
  color,
  plusColor,
  onPlus,
  label,
  style,
  sub,
  fill,
}: {
  /** A yellow bar that fills up every second behind the numbers (VIS income). */
  fill?: boolean;
  icon: ReactNode;
  value: string;
  /** Small second line under the value (e.g. "+202K / SEC"). */
  sub?: string;
  color: string;
  plusColor?: string;
  onPlus?: () => void;
  label: string;
  style?: CSSProperties;
}) {
  return (
    <div className="pill" style={{ ...(sub ? { height: 42 } : null), ...style }} role="group" aria-label={`${label}: ${value}${sub ? `, ${sub}` : ''}`}>
      {fill && (
        <span className="pill-fill-wrap" aria-hidden="true">
          <span className="pill-fill" />
        </span>
      )}
      {icon}
      {sub ? (
        <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1, minWidth: 0 }}>
          <span className="ol" style={{ color }}>
            {value}
          </span>
          <span className="ol ol-sm" style={{ color, fontSize: 11, marginTop: 1 }}>
            {sub}
          </span>
        </span>
      ) : (
        <span className="ol" style={{ color }}>
          {value}
        </span>
      )}
      {plusColor && (
        <button type="button" className="pill-plus" style={{ background: plusColor }} onClick={onPlus} aria-label={`${label} +`}>
          +
        </button>
      )}
    </div>
  );
}

export const SegmentedBar = memo(function SegmentedBar({ done, total, label }: { done: number; total: number; label: string }) {
  return (
    <div className="segbar" role="img" aria-label={label} style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < done ? 'on' : ''} />
      ))}
    </div>
  );
});

export function Modal({
  title,
  children,
  onClose,
  headBg = 'var(--panel-hi)',
  headColor,
  kicker,
  bodyStyle,
  wide,
}: {
  title: ReactNode;
  children: ReactNode;
  onClose?: () => void;
  headBg?: string;
  headColor?: string;
  kicker?: ReactNode;
  bodyStyle?: CSSProperties;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        style={{ maxWidth: wide ? 460 : 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head" style={{ background: headBg, color: headColor }}>
          {kicker}
          <div className="ol" style={{ fontSize: 24, lineHeight: 1.1 }}>
            {title}
          </div>
        </div>
        {onClose && (
          <ChunkyButton tone="red" className="modal-close" onClick={onClose} ariaLabel={t('common.close')}>
            <CloseIcon />
          </ChunkyButton>
        )}
        <div className="modal-body" style={bodyStyle}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Toasts() {
  const toasts = useGameStore((s) => s.toasts);
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((x) => (
        <div key={x.id} className="toast">
          {x.text}
        </div>
      ))}
    </div>
  );
}

export function SpeechBubble({ children, name }: { children: ReactNode; name?: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <HrAvatar />
      <div className="card-white" style={{ flex: 1, position: 'relative' }}>
        {name && <div style={{ font: '900 13px var(--font-body)', color: '#0F766E', marginBottom: 2 }}>{name}</div>}
        <div style={{ font: '700 15px/1.3 var(--font-body)' }}>{children}</div>
      </div>
    </div>
  );
}

/** HRmonie: a cheerful HR chatbot screen with a headset. Original art. */
export function HrAvatar({ size = 52 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="32" cy="32" r="29" fill="#0F766E" stroke="#1B1D22" strokeWidth="3.5" />
      <rect x="14" y="18" width="36" height="28" rx="9" fill="#CCFBF1" stroke="#1B1D22" strokeWidth="3" />
      <circle cx="25" cy="31" r="3.2" fill="#1B1D22" />
      <circle cx="39" cy="31" r="3.2" fill="#1B1D22" />
      <path d="M25 38 Q32 43 39 38" fill="none" stroke="#1B1D22" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M12 30 C12 10 52 10 52 30" fill="none" stroke="#1B1D22" strokeWidth="3" />
      <rect x="8" y="26" width="7" height="11" rx="3" fill="#F6C343" stroke="#1B1D22" strokeWidth="2.5" />
      <circle cx="47" cy="22" r="2" fill="#E58FA6" />
      <circle cx="17" cy="22" r="2" fill="#E58FA6" />
    </svg>
  );
}
