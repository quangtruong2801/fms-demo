import type { FC, ReactNode } from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: string;
  trendColor?: string;
  accentColor?: string;
  progress?: number;
  onClick?: () => void;
}

export const MetricCard: FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  trendColor = 'var(--accent-emerald)',
  accentColor = 'var(--accent-primary)',
  progress,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`glass-panel ${onClick ? 'glass-panel-interactive' : ''}`}
      style={{
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ minWidth: 0 }}>
          <span
            style={{
              fontSize: '13.5px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
            }}
          >
            {title}
          </span>
          <div
            className="tabular-nums"
            style={{
              fontSize: '28px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginTop: '4px',
              lineHeight: 1.2,
            }}
          >
            {value}
          </div>
        </div>

        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            color: accentColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      </div>

      {typeof progress === 'number' && (
        <div className="progress-track" style={{ marginTop: '12px' }}>
          <div
            className="progress-fill"
            style={{
              width: `${Math.max(0, Math.min(100, progress))}%`,
              background: accentColor,
            }}
          />
        </div>
      )}

      {(subtitle || trend) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginTop: typeof progress === 'number' ? '12px' : '14px',
            paddingTop: '10px',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '12.5px',
          }}
        >
          {subtitle && (
            <span
              style={{
                color: 'var(--text-muted)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {subtitle}
            </span>
          )}
          {trend && (
            <span
              style={{
                color: trendColor,
                fontWeight: 700,
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
                padding: '2.5px 7px',
                borderRadius: 'var(--radius-xs)',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
