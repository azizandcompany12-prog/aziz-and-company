import React, { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';

/**
 * Toggle Squash: rubbery squash-and-stretch toggle switch.
 * Uses GPU-accelerated transform transitions only.
 */
interface SquashToggleProps {
  checked: boolean;
  onLabel?: string;
  offLabel?: string;
  tone?: 'emerald' | 'amber' | 'rose';
  size?: 'sm' | 'md';
}

export const SquashToggle: React.FC<SquashToggleProps> = ({
  checked,
  onLabel,
  offLabel,
  tone = 'emerald',
  size = 'sm',
}) => {
  const [squashing, setSquashing] = useState(false);
  const prevRef = useRef(checked);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevRef.current !== checked) {
      prevRef.current = checked;
      setSquashing(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setSquashing(false), 180);
    }
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [checked]);

  const trackBg = checked
    ? tone === 'amber'
      ? 'bg-amber-600'
      : tone === 'rose'
        ? 'bg-rose-600'
        : 'bg-emerald-600'
    : 'bg-stone-300';

  const trackSize = size === 'sm' ? 'w-10 h-5.5 p-0.5' : 'w-12 h-6.5 p-0.5';
  const knobBase = size === 'sm' ? 'w-4.5 h-4.5' : 'w-5.5 h-5.5';
  const translateX = size === 'sm' ? (checked ? 18 : 0) : checked ? 22 : 0;

  return (
    <span className="inline-flex items-center gap-2 shrink-0">
      {(onLabel || offLabel) && (
        <span className="text-[11px] font-bold uppercase tracking-wide">
          {checked ? onLabel || 'ON' : offLabel || 'OFF'}
        </span>
      )}
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center rounded-full transition-colors duration-200 ${trackSize} ${trackBg}`}
      >
        <motion.span
          animate={{
            x: translateX,
            scaleX: squashing ? 1.32 : 1,
            scaleY: squashing ? 0.82 : 1,
          }}
          transition={{
            type: 'spring',
            stiffness: 520,
            damping: 26,
            mass: 0.7,
          }}
          className={`block rounded-full bg-white shadow-sm ${knobBase}`}
        />
      </span>
    </span>
  );
};

/**
 * Liquid Heart: SVG heart that fills bottom-to-top with a gentle slosh & spring pop.
 */
interface LiquidHeartButtonProps {
  active: boolean;
  onClick: () => void;
  ariaLabel: string;
  className?: string;
  iconClassName?: string;
}

export const LiquidHeartButton: React.FC<LiquidHeartButtonProps> = ({
  active,
  onClick,
  ariaLabel,
  className = '',
  iconClassName = 'w-4 h-4',
}) => {
  const clipId = useId();
  const [pulseKey, setPulseKey] = useState(0);
  const wasActive = useRef(active);

  useEffect(() => {
    if (active && !wasActive.current) {
      setPulseKey((k) => k + 1);
    }
    wasActive.current = active;
  }, [active]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!active) {
      setPulseKey((k) => k + 1);
    }
    onClick();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={ariaLabel}
      aria-pressed={active}
      className={`cursor-pointer select-none transition-transform active:scale-90 ${className}`}
    >
      <svg
        key={active ? `on-${pulseKey}` : 'off'}
        viewBox="0 0 24 24"
        fill="none"
        className={`${iconClassName} ${active && pulseKey > 0 ? 'az-heart-pop' : ''}`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M12 20.4s-7.2-4.6-9.2-8.7C1.2 8.4 3.2 4.8 6.9 4.8c2.1 0 3.7 1.1 5.1 2.8 1.4-1.7 3-2.8 5.1-2.8 3.7 0 5.7 3.6 4.1 6.9-2 4.1-9.2 8.7-9.2 8.7Z" />
          </clipPath>
        </defs>
        {active && (
          <g clipPath={`url(#${clipId})`}>
            <path
              className="az-heart-liquid"
              d="M0 4 Q6 1.5 12 4 T24 4 L24 24 L0 24 Z"
              fill="#e11d48"
            />
          </g>
        )}
        <path
          d="M12 20.4s-7.2-4.6-9.2-8.7C1.2 8.4 3.2 4.8 6.9 4.8c2.1 0 3.7 1.1 5.1 2.8 1.4-1.7 3-2.8 5.1-2.8 3.7 0 5.7 3.6 4.1 6.9-2 4.1-9.2 8.7-9.2 8.7Z"
          stroke={active ? '#be123c' : '#f43f5e'}
          strokeWidth={active ? 1.8 : 2}
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
};

/**
 * Magnetic Button Wrapper: subtly leans toward cursor on desktop fine pointers.
 * Completely static on touch / mobile devices.
 */
interface MagneticWrapperProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

export const MagneticWrapper: React.FC<MagneticWrapperProps> = ({
  children,
  strength = 0.16,
  className = 'inline-block',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const finePointerRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    finePointerRef.current =
      window.matchMedia('(pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!finePointerRef.current || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-7, Math.min(7, (e.clientX - cx) * strength));
    const dy = Math.max(-5, Math.min(5, (e.clientY - cy) * strength));
    setOffset({ x: dx, y: dy });
  };

  const handleLeave = () => {
    if (offset.x !== 0 || offset.y !== 0) setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 320, damping: 22, mass: 0.45 }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Hold to Confirm: press and hold for ~1.1s to confirm a destructive action.
 * Releasing early drains the fill bar smoothly to prevent accidental cancellations.
 */
interface HoldToConfirmButtonProps {
  onConfirm: () => void;
  label: string;
  holdingLabel?: string;
  busyLabel?: string;
  holdDurationMs?: number;
  disabled?: boolean;
  busy?: boolean;
  className?: string;
}

export const HoldToConfirmButton: React.FC<HoldToConfirmButtonProps> = ({
  onConfirm,
  label,
  holdingLabel = 'Keep holding…',
  busyLabel = 'Working…',
  holdDurationMs = 1100,
  disabled = false,
  busy = false,
  className = '',
}) => {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef<number | null>(null);
  const firedRef = useRef(false);

  const clearHold = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const startHold = () => {
    if (disabled || busy) return;
    firedRef.current = false;
    setHolding(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      firedRef.current = true;
      setHolding(false);
      timerRef.current = null;
      try {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(35);
        }
      } catch {
        // ignore vibration unsupported
      }
      onConfirm();
    }, holdDurationMs);
  };

  const endHold = () => {
    if (firedRef.current) {
      firedRef.current = false;
      return;
    }
    clearHold();
  };

  return (
    <button
      type="button"
      disabled={disabled || busy}
      onPointerDown={startHold}
      onPointerUp={endHold}
      onPointerLeave={endHold}
      onPointerCancel={endHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          endHold();
        }
      }}
      aria-label={`${label} (press and hold to confirm)`}
      className={`relative overflow-hidden select-none touch-none px-3.5 py-2 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${className}`}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ scaleX: holding ? 1 : 0 }}
        transition={{
          duration: holding ? holdDurationMs / 1000 : 0.22,
          ease: holding ? 'linear' : 'easeOut',
        }}
        className="pointer-events-none absolute inset-0 bg-rose-950/65 origin-left"
      />
      <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
        {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        <span>{busy ? busyLabel : holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
};

/**
 * Skeleton Handoff: calm shimmer placeholder while lazy pages load.
 */
export const PageSkeleton: React.FC<{ variant?: 'owner' | 'page' }> = ({ variant = 'page' }) => {
  if (variant === 'owner') {
    return (
      <div className="min-h-screen w-full bg-[#FAF9F5] flex flex-col">
        <div className="h-16 bg-[#05231A] px-4 sm:px-6 flex items-center justify-between">
          <div className="space-y-1.5">
            <div className="h-5 w-40 rounded bg-white/15" />
            <div className="h-3 w-56 rounded bg-white/10" />
          </div>
          <div className="h-9 w-28 rounded-lg bg-white/10" />
        </div>
        <div className="h-12 bg-white border-b-2 border-stone-200 px-4 sm:px-6 flex items-center gap-3">
          <div className="h-6 w-24 rounded-lg az-skeleton" />
          <div className="h-6 w-24 rounded-lg az-skeleton" />
          <div className="h-6 w-24 rounded-lg az-skeleton" />
          <div className="h-6 w-28 rounded-lg az-skeleton hidden sm:block" />
        </div>
        <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="h-28 rounded-2xl border border-stone-200 az-skeleton" />
            <div className="h-28 rounded-2xl border border-stone-200 az-skeleton" />
            <div className="h-28 rounded-2xl border border-stone-200 az-skeleton" />
            <div className="h-28 rounded-2xl border border-stone-200 az-skeleton" />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="h-64 rounded-2xl border border-stone-200 az-skeleton" />
            <div className="h-64 rounded-2xl border border-stone-200 az-skeleton" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="h-9 w-64 rounded-xl az-skeleton" />
      <div className="h-4 w-96 max-w-full rounded-lg az-skeleton" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
        <div className="h-44 rounded-2xl az-skeleton" />
        <div className="h-44 rounded-2xl az-skeleton" />
        <div className="h-44 rounded-2xl az-skeleton" />
      </div>
    </div>
  );
};
