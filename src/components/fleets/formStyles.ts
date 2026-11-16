import type { CSSProperties } from 'react';

export const inputStyle: CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  borderRadius: '9px',
  border: '1px solid var(--border-medium)',
  background: 'var(--bg-surface-elevated)',
  color: 'var(--text-primary)',
  fontSize: '14px',
  fontFamily: 'inherit',
  outline: 'none',
  boxSizing: 'border-box',
};

export const labelStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
  fontSize: '13px',
  fontWeight: 600,
  color: 'var(--text-secondary)',
};

export const hintStyle: CSSProperties = {
  fontSize: '12px',
  color: 'var(--text-muted)',
  lineHeight: 1.45,
};

export const errorBoxStyle: CSSProperties = {
  padding: '10px 14px',
  borderRadius: '9px',
  fontSize: '13px',
  background: 'rgba(239, 68, 68, 0.12)',
  border: '1px solid rgba(239, 68, 68, 0.35)',
  color: '#FCA5A5',
  whiteSpace: 'pre-wrap',
};
