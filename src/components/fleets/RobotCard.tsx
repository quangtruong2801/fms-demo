import type { FC } from 'react';
import {
  Bot,
  Battery,
  BatteryCharging,
  Navigation,
  Pause,
  Play,
  AlertTriangle,
  Compass,
  MapPin,
  Layers,
} from 'lucide-react';
import { RobotState } from '../../types/rmf';
import { useFms } from '../../context/FmsContext';

interface RobotCardProps {
  robot: RobotState;
  fleetName: string;
}

export const RobotCard: FC<RobotCardProps> = ({ robot, fleetName }) => {
  const { setRobotCommission, setSelectedRobot, setSelectedTaskId, setActiveTab } = useFms();

  const batteryPercent = Math.round(robot.battery <= 1 ? robot.battery * 100 : robot.battery);
  const isLowBattery = batteryPercent < 20;
  const isError = robot.mode === 'emergency' || robot.mode === 'error';

  const modeAccent = isError
    ? '#EF4444'
    : robot.mode === 'charging'
    ? '#F59E0B'
    : robot.mode === 'moving'
    ? 'var(--accent-sky)'
    : '#64748B';

  const battColor = isLowBattery ? '#EF4444' : batteryPercent < 50 ? '#F59E0B' : '#10B981';

  return (
    <div
      className="glass-panel glass-panel-interactive"
      style={{
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div>
        {/* Top Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                background: 'var(--bg-surface-elevated)',
                border: `1px solid ${isError ? 'rgba(239, 68, 68, 0.4)' : 'var(--border-subtle)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: modeAccent,
                flexShrink: 0,
              }}
            >
              <Bot size={20} />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <h4
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: '14.5px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {robot.name}
                </h4>
                {!robot.commissioned && (
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      padding: '1.5px 6px',
                      borderRadius: '4px',
                      background: 'rgba(239, 68, 68, 0.14)',
                      color: '#FCA5A5',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                    }}
                  >
                    PAUSED
                  </span>
                )}
              </div>
              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                {fleetName} · {robot.model || 'Autonomous Mobile Unit'}
              </span>
            </div>
          </div>

          <span className={`status-badge status-${robot.mode}`}>{robot.mode}</span>
        </div>

        {/* Battery & Health Box */}
        <div
          style={{
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '12px 14px',
            marginBottom: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px' }}>
              {robot.mode === 'charging' ? (
                <BatteryCharging size={16} color="var(--accent-amber)" />
              ) : (
                <Battery size={16} color={battColor} />
              )}
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                {robot.mode === 'charging' ? 'Docked Charging' : 'Battery Telemetry'}
              </span>
            </div>
            <span
              className="tabular-nums"
              style={{
                fontSize: '13.5px',
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                color: battColor,
              }}
            >
              {batteryPercent}%
            </span>
          </div>

          <div className="progress-track" style={{ height: '4px' }}>
            <div
              className="progress-fill"
              style={{
                width: `${batteryPercent}%`,
                background: battColor,
              }}
            />
          </div>
        </div>

        {/* Spatial Pose Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '8px',
            fontSize: '12px',
            marginBottom: '12px',
          }}
        >
          <div
            style={{
              padding: '8px 10px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: '6px',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--text-muted)' }}>
              <MapPin size={12} />
              <span>Floor {robot.location.level_name}</span>
            </div>
            <div className="mono-telemetry" style={{ marginTop: '2px', fontWeight: 600 }}>
              {robot.location.x.toFixed(1)}, {robot.location.y.toFixed(1)}
            </div>
          </div>

          <div
            style={{
              padding: '8px 10px',
              background: 'var(--bg-surface-elevated)',
              borderRadius: '6px',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--text-muted)' }}>
              <Compass size={12} />
              <span>Heading & Speed</span>
            </div>
            <div className="mono-telemetry" style={{ marginTop: '2px', fontWeight: 600 }}>
              {(robot.location.yaw * (180 / Math.PI)).toFixed(0)}° · {(robot.location.speed || 0).toFixed(1)} m/s
            </div>
          </div>
        </div>

        {/* Task Assignment Slot */}
        {robot.task_id ? (
          <div
            onClick={() => {
              setSelectedTaskId(robot.task_id);
              setActiveTab('tasks');
            }}
            title="Inspect assigned task"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              marginBottom: '14px',
              fontSize: '12.5px',
              cursor: 'pointer',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
              <Layers size={13} color="var(--accent-sky)" />
              <span>Mission:</span>
            </span>
            <span className="mono-telemetry" style={{ fontWeight: 700 }}>
              {robot.task_id}
            </span>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'var(--bg-surface-elevated)',
              border: '1px dashed var(--border-subtle)',
              marginBottom: '14px',
              fontSize: '12px',
              color: 'var(--text-muted)',
            }}
          >
            <span>Assignment Pool</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', fontWeight: 600 }}>STANDBY</span>
          </div>
        )}

        {/* Active Issues if any */}
        {robot.issues && robot.issues.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 10px',
              borderRadius: '6px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.28)',
              color: '#FCA5A5',
              fontSize: '12px',
              marginBottom: '14px',
            }}
          >
            <AlertTriangle size={14} color="#EF4444" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {robot.issues[0]}
            </span>
          </div>
        )}
      </div>

      {/* Card Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setSelectedRobot(robot);
            setActiveTab('map');
          }}
          className="btn btn-secondary btn-sm"
          style={{ flex: 1 }}
        >
          <Navigation size={13} color="var(--accent-sky)" />
          <span>Locate on Map</span>
        </button>

        <button
          type="button"
          onClick={() => setRobotCommission(fleetName, robot.name, !robot.commissioned)}
          className={`btn btn-sm ${robot.commissioned ? 'btn-danger' : 'btn-primary'}`}
          title={robot.commissioned ? 'Decommission Robot' : 'Commission Robot'}
        >
          {robot.commissioned ? <Pause size={13} /> : <Play size={13} />}
          <span>{robot.commissioned ? 'Pause' : 'Resume'}</span>
        </button>
      </div>
    </div>
  );
};
