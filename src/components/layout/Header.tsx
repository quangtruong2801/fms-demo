import { useState, useEffect, type FC } from 'react';
import {
  ShieldAlert,
  Radio,
  Clock,
  Bell,
  Layers,
  Activity,
  RotateCcw,
  Menu,
  Building2,
  Sun,
  Moon,
  Languages,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { NavigationTab } from '../../types/fms';

interface HeaderProps {
  onOpenEStopModal: () => void;
  onToggleSidebar?: () => void;
}

const TAB_TITLES: Record<NavigationTab, { title: string; section: string }> = {
  overview: { title: 'Cockpit Overview', section: 'Operations' },
  map: { title: 'Digital Twin Map', section: 'Operations' },
  tasks: { title: 'Task Center', section: 'Operations' },
  fleets: { title: 'Fleets & Telemetry', section: 'Fleet & Facility' },
  infrastructure: { title: 'Doors & Elevators', section: 'Fleet & Facility' },
  alerts: { title: 'Alerts & Incidents', section: 'Fleet & Facility' },
  'traffic-editor': { title: 'Traffic Editor', section: 'Engineering' },
  setup: { title: 'Setup Wizard', section: 'Engineering' },
  settings: { title: 'System Config', section: 'Engineering' },
};

export const Header: FC<HeaderProps> = ({ onOpenEStopModal, onToggleSidebar }) => {
  const {
    activeTab,
    buildingMap,
    fleets,
    tasks,
    alerts,
    settings,
    updateSettings,
    isBackendConnected,
    isEStopActive,
    resetEStop,
    setActiveTab,
  } = useFms();

  const [timeStr, setTimeStr] = useState<string>('');
  const [windowWidth, setWindowWidth] = useState<number>(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-US', { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const totalRobots = fleets.reduce((acc, f) => acc + f.robots.length, 0);
  const activeRobots = fleets.reduce(
    (acc, f) => acc + f.robots.filter((r) => r.commissioned && r.mode !== 'emergency').length,
    0,
  );
  const underwayTasks = tasks.filter((t) => t.status === 'underway').length;
  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged).length;

  const isCompact = windowWidth <= 1180;
  const isMobile = windowWidth <= 768;
  const tabMeta = TAB_TITLES[activeTab] || TAB_TITLES.overview;

  const modeColor = settings.simulationMode
    ? 'var(--accent-amber)'
    : isBackendConnected
    ? 'var(--accent-emerald)'
    : 'var(--accent-crimson)';

  const modeBg = settings.simulationMode
    ? 'rgba(245, 158, 11, 0.12)'
    : isBackendConnected
    ? 'rgba(16, 185, 129, 0.12)'
    : 'rgba(239, 68, 68, 0.12)';

  const modeBorder = settings.simulationMode
    ? 'rgba(245, 158, 11, 0.32)'
    : isBackendConnected
    ? 'rgba(16, 185, 129, 0.32)'
    : 'rgba(239, 68, 68, 0.32)';

  return (
    <header
      style={{
        height: '56px',
        background: isEStopActive
          ? 'rgba(239, 68, 68, 0.12)'
          : 'var(--bg-card)',
        borderBottom: isEStopActive
          ? '1px solid rgba(239, 68, 68, 0.45)'
          : '1px solid var(--border-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: isMobile ? '0 12px' : '0 20px',
        zIndex: 45,
        gap: '12px',
        flexShrink: 0,
      }}
    >
      {/* Left: Mobile drawer button + Active Context / Facility */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        {onToggleSidebar && isMobile && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="btn btn-secondary btn-sm"
            style={{ padding: '6px' }}
            aria-label="Toggle navigation menu"
          >
            <Menu size={16} />
          </button>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: isMobile ? '14px' : '15.5px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {tabMeta.title}
              </span>
              {!isCompact && (
                <span
                  style={{
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-muted)',
                    padding: '2px 7px',
                    borderRadius: '4px',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    fontWeight: 600,
                  }}
                >
                  {tabMeta.section}
                </span>
              )}
            </div>
          </div>

          {!isCompact && buildingMap?.name && (
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              title="Open Digital Twin Map"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '12.5px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Building2 size={13} color="var(--accent-sky)" />
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{buildingMap.name}</span>
              <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '11.5px', fontWeight: 600 }}>
                {buildingMap.levels?.length || 1}F
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Right: Real-time System Telemetry Indicators */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: isCompact ? '8px' : '10px',
          flexShrink: 1,
          justifyContent: 'flex-end',
        }}
      >
        {/* Mode / Server status */}
        <button
          type="button"
          onClick={() => updateSettings({ simulationMode: !settings.simulationMode })}
          title="Click to toggle Simulation Mode / Real RMF Backend connection"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '6px',
            background: modeBg,
            border: `1px solid ${modeBorder}`,
            cursor: 'pointer',
            transition: 'all 0.15s',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            outline: 'none',
          }}
        >
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: modeColor,
            }}
          />
          <Radio size={12} color={modeColor} />
          <span
            style={{
              fontSize: '12px',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.02em',
              color: modeColor,
            }}
          >
            {isCompact
              ? settings.simulationMode
                ? 'SIM'
                : isBackendConnected
                ? 'LIVE'
                : 'OFFLINE'
              : settings.simulationMode
              ? 'SIMULATION'
              : isBackendConnected
              ? 'RMF LIVE'
              : 'OFFLINE'}
          </span>
        </button>

        {/* Robot Health Pill */}
        <button
          type="button"
          onClick={() => setActiveTab('fleets')}
          title={`${activeRobots} active out of ${totalRobots} total robots — Click to view fleets`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12.5px',
            color: 'var(--text-secondary)',
            background: 'var(--bg-surface-elevated)',
            padding: '4px 10px',
            borderRadius: '6px',
            border: '1px solid var(--border-subtle)',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            cursor: 'pointer',
          }}
        >
          <Activity size={13} color="var(--accent-sky)" />
          {!isCompact && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Fleet</span>}
          <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '12.5px' }}>
            {activeRobots}/{totalRobots}
          </strong>
        </button>

        {/* Tasks Pill */}
        {!isMobile && (
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            title={`${underwayTasks} active missions underway — Click to view tasks`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12.5px',
              color: 'var(--text-secondary)',
              background: 'var(--bg-surface-elevated)',
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid var(--border-subtle)',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              cursor: 'pointer',
            }}
          >
            <Layers size={13} color="var(--accent-emerald)" />
            {!isCompact && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Tasks</span>}
            <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', fontSize: '12.5px' }}>
              {underwayTasks}
            </strong>
          </button>
        )}

        {/* Master E-Stop Button */}
        {isEStopActive ? (
          <button
            type="button"
            onClick={resetEStop}
            className="btn btn-sm"
            style={{
              background: '#059669',
              color: '#FFFFFF',
              padding: '5px 12px',
              borderRadius: '6px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              fontWeight: 600,
            }}
          >
            <RotateCcw size={13} />
            <span>{isCompact ? 'RESET' : 'RESET E-STOP'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenEStopModal}
            className="btn btn-danger btn-sm"
            style={{
              background: '#DC2626',
              fontWeight: 600,
              letterSpacing: '0.03em',
              padding: '5px 12px',
              borderRadius: '6px',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <ShieldAlert size={14} />
            <span>{isCompact ? 'E-STOP' : 'EMERGENCY STOP'}</span>
          </button>
        )}

        {/* Notifications */}
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          title="View Alerts & Incident Center"
          style={{
            position: 'relative',
            cursor: 'pointer',
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            background: unacknowledgedAlerts > 0 ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-surface-elevated)',
            border: `1px solid ${
              unacknowledgedAlerts > 0 ? 'rgba(239, 68, 68, 0.4)' : 'var(--border-subtle)'
            }`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Bell size={14} color={unacknowledgedAlerts > 0 ? '#FCA5A5' : 'var(--text-secondary)'} />
          {unacknowledgedAlerts > 0 && (
            <span
              style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                background: 'var(--accent-crimson)',
                color: '#FFFFFF',
                fontSize: '10px',
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                minWidth: '16px',
                height: '16px',
                padding: '0 4px',
                borderRadius: '999px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid var(--bg-card)',
              }}
            >
              {unacknowledgedAlerts}
            </span>
          )}
        </button>

        {/* Language Translate Toggle */}
        <button
          type="button"
          onClick={() => updateSettings({ language: settings.language === 'vi' ? 'en' : 'vi' })}
          title={settings.language === 'vi' ? 'Chuyển sang English (Switch to English)' : 'Switch to Tiếng Việt (Chuyển sang Tiếng Việt)'}
          style={{
            cursor: 'pointer',
            height: '32px',
            padding: '0 9px',
            borderRadius: '6px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            flexShrink: 0,
            color: 'var(--text-secondary)',
            fontSize: '12px',
            fontFamily: 'var(--font-mono)',
            fontWeight: 700,
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-medium)';
            e.currentTarget.style.color = 'var(--text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            e.currentTarget.style.color = 'var(--text-secondary)';
          }}
        >
          <Languages size={15} color="var(--accent-sky)" />
          <span>{settings.language === 'vi' ? 'VI' : 'EN'}</span>
        </button>

        {/* Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={() => updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' })}
          title={settings.theme === 'light' ? 'Switch to Dark Mode (Chuyển sang chế độ tối)' : 'Switch to Light Mode (Chuyển sang chế độ sáng)'}
          style={{
            cursor: 'pointer',
            width: '32px',
            height: '32px',
            borderRadius: '6px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            color: settings.theme === 'light' ? '#D97706' : 'var(--accent-sky)',
            transition: 'all 0.15s ease',
          }}
        >
          {settings.theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>

        {/* Time sync */}
        {!isCompact && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-secondary)',
              paddingLeft: '10px',
              borderLeft: '1px solid var(--border-subtle)',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <Clock size={13} color="var(--text-muted)" />
            <span>{timeStr}</span>
          </div>
        )}
      </div>
    </header>
  );
};
