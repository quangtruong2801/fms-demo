import type { FC } from 'react';
import {
  X,
  Battery,
  BatteryCharging,
  Navigation,
  Lock,
  AlertTriangle,
  Play,
  Pause,
  Bot,
  ExternalLink,
} from 'lucide-react';
import { RobotState } from '../../types/rmf';
import { useFms } from '../../context/FmsContext';

interface RobotDetailDrawerProps {
  robot: RobotState;
  onClose: () => void;
  onFollowRobot: (robotName: string) => void;
  isFollowing: boolean;
}

export const RobotDetailDrawer: FC<RobotDetailDrawerProps> = ({
  robot,
  onClose,
  onFollowRobot,
  isFollowing,
}) => {
  const { fleets, setRobotCommission, cancelTask, setSelectedTaskId, setActiveTab } = useFms();

  const fleet = fleets.find((f) => f.robots.some((r) => r.name === robot.name));
  const fleetName = fleet?.name || 'UnknownFleet';

  const batteryPercent = Math.round(robot.battery * 100);
  const isBatteryLow = batteryPercent < 20;
  const batteryColor = isBatteryLow
    ? '#EF4444'
    : robot.mode === 'charging'
    ? '#F59E0B'
    : '#10B981';

  return (
    <div
      className="hud-panel"
      style={{
        position: 'absolute',
        top: '16px',
        bottom: '16px',
        right: '16px',
        width: '364px',
        maxWidth: 'calc(100% - 32px)',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 25,
        overflow: 'hidden',
        animation: 'fadeIn 0.2s ease-out',
      }}
    >
      {/* Header */}
      <div
        className="modal-header"
        style={{ padding: '16px 18px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'rgba(0, 240, 255, 0.1)',
              border: '1px solid rgba(0, 240, 255, 0.28)',
              color: 'var(--accent-cyan)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Bot size={19} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>{robot.name}</h3>
              <span className={`status-badge status-${robot.mode}`}>{robot.mode}</span>
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {fleetName} • {robot.model || 'Standard AGV'}
            </span>
          </div>
        </div>
        <button type="button" onClick={onClose} className="modal-close-btn" aria-label="Close telemetry drawer">
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div
        style={{
          flex: 1,
          padding: '18px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* Battery Telemetry Card */}
        <div
          style={{
            padding: '14px 16px',
            borderRadius: '12px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: `${batteryColor}1e`,
                  border: `1px solid ${batteryColor}44`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: batteryColor,
                }}
              >
                {robot.mode === 'charging' ? (
                  <BatteryCharging size={21} />
                ) : (
                  <Battery size={21} />
                )}
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Battery Telemetry</div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: '22px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}
                >
                  {batteryPercent}%
                </div>
              </div>
            </div>

            <span
              style={{
                fontSize: '11.5px',
                fontFamily: 'var(--font-mono)',
                color: robot.mode === 'charging' ? '#FBBF24' : 'var(--text-secondary)',
                fontWeight: 700,
              }}
            >
              {robot.mode === 'charging' ? 'CHARGING' : 'ACTIVE'}
            </span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${Math.min(100, Math.max(0, batteryPercent))}%`,
                background: batteryColor,
              }}
            />
          </div>
        </div>

        {/* Spatial Coordinates & Telemetry */}
        <div
          style={{
            padding: '14px 16px',
            borderRadius: '12px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '10px',
            }}
          >
            Spatial Telemetry (2D Pose)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {[
              {
                label: 'Position (X, Y)',
                value: `${robot.location.x.toFixed(1)}, ${robot.location.y.toFixed(1)} m`,
              },
              {
                label: 'Heading (Yaw)',
                value: `${(robot.location.yaw * (180 / Math.PI)).toFixed(1)}°`,
              },
              {
                label: 'Velocity',
                value: robot.location.speed ? `${robot.location.speed.toFixed(2)} m/s` : '0.00 m/s',
              },
              {
                label: 'Floor Level',
                value: robot.location.level_name,
              },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: '9px 10px',
                  borderRadius: '8px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'block' }}>
                  {item.label}
                </span>
                <div className="mono-telemetry" style={{ marginTop: '3px', fontSize: '13px', fontWeight: 600 }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assigned Task Info */}
        <div
          style={{
            padding: '14px 16px',
            borderRadius: '12px',
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              fontSize: '11.5px',
              fontWeight: 700,
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '8px',
            }}
          >
            Current Assignment
          </div>

          {robot.task_id ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span className="mono-telemetry" style={{ fontWeight: 700, fontSize: '13px' }}>
                  {robot.task_id}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTaskId(robot.task_id);
                    setActiveTab('tasks');
                  }}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '5px 10px', fontSize: '12px' }}
                >
                  <span>Inspect</span>
                  <ExternalLink size={12} />
                </button>
              </div>

              {robot.path && robot.path.length > 0 && (
                <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Waypoints queued: <strong style={{ color: 'var(--text-primary)' }}>{robot.path.length}</strong>
                </div>
              )}

              <button
                type="button"
                onClick={() => cancelTask(robot.task_id!)}
                className="btn btn-danger btn-sm"
                style={{ width: '100%', marginTop: '12px' }}
              >
                Abort &amp; Cancel Task
              </button>
            </div>
          ) : (
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              No active task assigned. Robot is available in fleet pool.
            </div>
          )}
        </div>

        {/* Mutex Groups */}
        {robot.mutex_groups && robot.mutex_groups.length > 0 && (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '12px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '8px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Lock size={12} color="var(--accent-amber)" />
              <span>Acquired Mutex Zones</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {robot.mutex_groups.map((mg) => (
                <span
                  key={mg}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    background: 'rgba(245, 158, 11, 0.12)',
                    color: '#FBBF24',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                  }}
                >
                  {mg}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Reported Issues */}
        {robot.issues && robot.issues.length > 0 && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontWeight: 700,
                color: '#FCA5A5',
                marginBottom: '5px',
              }}
            >
              <AlertTriangle size={14} />
              <span>Active Diagnostics</span>
            </div>
            {robot.issues.map((issue, idx) => (
              <div key={idx} style={{ fontSize: '11.5px', color: '#FECACA', lineHeight: 1.45 }}>
                • {issue}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div
        style={{
          padding: '14px 18px',
          borderTop: '1px solid var(--border-subtle)',
          background: 'var(--bg-surface-elevated)',
          display: 'flex',
          gap: '10px',
        }}
      >
        <button
          type="button"
          onClick={() => onFollowRobot(robot.name)}
          className={`btn btn-sm ${isFollowing ? 'btn-primary' : 'btn-secondary'}`}
          style={{ flex: 1 }}
        >
          <Navigation size={14} />
          <span>{isFollowing ? 'Tracking' : 'Follow Cam'}</span>
        </button>

        <button
          type="button"
          onClick={() => setRobotCommission(fleetName, robot.name, !robot.commissioned)}
          className={`btn btn-sm ${robot.commissioned ? 'btn-danger' : 'btn-primary'}`}
          style={{ flex: 1 }}
        >
          {robot.commissioned ? <Pause size={14} /> : <Play size={14} />}
          <span>{robot.commissioned ? 'Decommission' : 'Commission'}</span>
        </button>
      </div>
    </div>
  );
};
