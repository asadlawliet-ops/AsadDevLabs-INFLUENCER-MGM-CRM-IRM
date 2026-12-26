'use client';

import React, { useEffect } from 'react';
import { Check } from 'lucide-react';

let materialWebLoaded = false;

/** Lazily registers official Google @material/web v2.5.0 Web Components on the client. */
export function useMaterialWebRegistry() {
  useEffect(() => {
    if (materialWebLoaded || typeof window === 'undefined') return;
    materialWebLoaded = true;
    void Promise.all([
      import('@material/web/button/filled-button.js'),
      import('@material/web/button/filled-tonal-button.js'),
      import('@material/web/button/outlined-button.js'),
      import('@material/web/switch/switch.js'),
      import('@material/web/progress/linear-progress.js'),
      import('@material/web/ripple/ripple.js'),
    ]).catch(() => {
      // Safe fallback to M3 CSS tokens when running in restricted environments
    });
  }, []);
}

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export function BrandLogo({ size = 38 }: { size?: number }) {
  return (
    <img
      src={`${BASE_PATH}/logo.png`}
      alt="AsadDevLabs Logo"
      width={size}
      height={size}
      className="irm-logo-img"
      style={{ width: size, height: size }}
    />
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

/**
 * Official Material Design 3 Single-Select Segmented Button Group
 * (Replaces underline tab bars across the entire workspace).
 */
export function M3Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="m3-segmented" role="radiogroup" aria-label={ariaLabel || 'View selector'}>
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`m3-seg-btn ${selected ? 'selected' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {selected ? <Check size={14} strokeWidth={2.5} /> : opt.icon}
            <span>{opt.label}</span>
            {opt.badge !== undefined && (
              <span
                className="num"
                style={{
                  fontSize: 11,
                  opacity: selected ? 0.92 : 0.72,
                  paddingLeft: 2,
                }}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type ChipTone = 'neutral' | 'primary' | 'success' | 'warning' | 'info' | 'error';

export function M3Chip({
  children,
  tone = 'neutral',
  dot = false,
}: {
  children: React.ReactNode;
  tone?: ChipTone;
  dot?: boolean;
}) {
  return (
    <span className={`m3-chip ${tone === 'neutral' ? '' : tone}`}>
      {dot && <span className="m3-dot" />}
      {children}
    </span>
  );
}

export function M3Switch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      style={{
        width: 46,
        height: 26,
        borderRadius: 9999,
        border: checked
          ? '1px solid var(--md-sys-color-primary)'
          : '1px solid var(--md-sys-color-outline)',
        background: checked
          ? 'var(--md-sys-color-primary-container)'
          : 'var(--md-sys-color-surface-container-highest)',
        position: 'relative',
        cursor: 'pointer',
        transition: 'background 160ms, border-color 160ms',
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 3,
          left: checked ? 23 : 3,
          width: 18,
          height: 18,
          borderRadius: 9999,
          background: checked
            ? 'var(--md-sys-color-primary)'
            : 'var(--md-sys-color-on-surface-variant)',
          transition: 'left 160ms var(--md-sys-motion-standard), background 160ms',
        }}
      />
    </button>
  );
}

export function M3Progress({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      style={{
        width: '100%',
        height: 6,
        borderRadius: 9999,
        background: 'var(--md-sys-color-surface-container-highest)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${clamped}%`,
          height: '100%',
          borderRadius: 9999,
          background: 'var(--md-sys-color-primary)',
          transition: 'width 260ms var(--md-sys-motion-standard)',
        }}
      />
    </div>
  );
}

export function M3Avatar({
  name,
  size = 34,
  accent,
}: {
  name: string;
  size?: number;
  accent?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: 9999,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-heading)',
        fontWeight: 700,
        fontSize: Math.round(size * 0.36),
        background: accent
          ? `color-mix(in srgb, ${accent} 22%, var(--md-sys-color-surface-container-highest))`
          : 'var(--md-sys-color-primary-container)',
        color: accent || 'var(--md-sys-color-on-primary-container)',
        border: '1px solid var(--md-sys-color-outline-variant)',
        flexShrink: 0,
      }}
    >
      {initials || 'CR'}
    </span>
  );
}

export function M3Sparkline({
  data,
  color = 'var(--md-sys-color-primary)',
  width = 76,
  height = 28,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = Math.max(max - min, 1);
  const pts = data
    .map((d, i) => {
      const x = (i / Math.max(data.length - 1, 1)) * width;
      const y = height - ((d - min) / span) * (height - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}
