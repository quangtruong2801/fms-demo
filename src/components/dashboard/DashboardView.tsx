import { useState, type FC } from 'react';
import {
  Bot,
  Activity,
  Layers,
  ShieldCheck,
  DoorClosed,
  DoorOpen,
  Lock,
  Unlock,
  ChevronRight,
  Battery,
  BatteryCharging,
  Map as MapIcon,
  Plus,
  ArrowUpDown,
  AlertOctagon,
  Radio,
  Clock,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { MetricCard } from './MetricCard';
import { TaskDispatcherModal } from '../tasks/TaskDispatcherModal';
import { TaskInspectorModal } from '../tasks/TaskInspectorModal';

export const DashboardView: FC = () => {
  const {
    fleets,
    tasks,
    alerts,
    doorStates,
    liftStates,
    mutexGroups,
    buildingMap,
    isEStopActive,
    isBackendConnected,
    settings,
    setActiveTab,
    setSelectedRobot,
    toggleDoor,
  } = useFms();

  const [isDispatcherOpen, setIsDispatcherOpen] = useState(false);
  const [inspectTaskId, setInspectTaskId] = useState<string | null>(null);

  const allRobots = fleets.flatMap((f) => f.robots.map((r) => ({ ...r, fleetName: f.name })));
  const totalRobots = allRobots.length;
  const movingRobots = allRobots.filter((r) => r.mode === 'moving').length;
  const chargingRobots = allRobots.filter((r) => r.mode === 'charging').length;
  const idleRobots = allRobots.filter((r) => r.mode === 'idle' || r.mode === 'waiting' || r.mode === 'docked').length;
  const errorRobots = allRobots.filter((r) => r.mode === 'emergency' || r.mode === 'error').length;

  const readinessPct = Math.round(((totalRobots - errorRobots) / (totalRobots || 1)) * 100);
  const avgBatteryPct =
    totalRobots > 0
      ? Math.round(
          (allRobots.reduce((sum, r) => sum + (r.battery <= 1 ? r.battery * 100 : r.battery), 0) /
            totalRobots),
        )
      : 0;

  const underwayTasks = tasks.filter((t) => t.status === 'underway');
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const queuedTasks = tasks.filter((t) => t.status === 'queued' || t.status === 'pending');
  const recentQueueOrDone = [...queuedTasks, ...completedTasks].slice(0, 6);

  const doorsList = Object.values(doorStates);
  const openDoors = doorsList.filter((d) => d.mode_string === 'open').length;
  const liftsList = Object.values(liftStates);
  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged);
  const criticalAlerts = alerts.filter((a) => a.severity === 'critical');

  return (
    <div className="page-stack">
      {/* Command Overview Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Radio size={12} />
            <span>Fleet Operations</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h1 className="page-title">{buildingMap.name || (isBackendConnected ? 'Connected Facility' : 'Hệ thống (Trống)')}</h1>
            <span
              className={`status-badge ${
                isEStopActive
                  ? 'status-emergency'
                  : settings.simulationMode
                  ? 'status-charging'
                  : isBackendConnected
                  ? 'status-completed'
                  : 'status-idle'
              }`}
            >
              {isEStopActive
                ? 'E-STOP ACTIVE'
                : settings.simulationMode
                ? 'SIMULATION'
                : isBackendConnected
                ? 'RMF ONLINE'
                : 'OFFLINE'}
            </span>
          </div>
          <p className="page-subtitle">
            {fleets.length} fleets • {totalRobots} robots connected • Floor levels: {buildingMap.levels?.length || 0} • Avg SoC: {avgBatteryPct}%
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => setActiveTab('map')} className="btn btn-secondary">
            <MapIcon size={14} />
            <span>Digital Twin Map</span>
          </button>
          <button type="button" onClick={() => setIsDispatcherOpen(true)} className="btn btn-primary">
            <Plus size={14} />
            <span>Dispatch Mission</span>
          </button>
        </div>
      </div>

      {/* E-Stop Warning Strip if Engaged */}
      {isEStopActive && (
        <div className="notice-banner notice-error">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertOctagon size={17} color="#EF4444" />
            <span>
              <strong>Emergency Stop Engaged:</strong> All robotic units are stopped and mission dispatches are suspended.
            </span>
          </div>
        </div>
      )}

      {/* KPI Top Row */}
      <div className="kpi-grid">
        <MetricCard
          title="Fleet Readiness"
          value={`${readinessPct}%`}
          subtitle={`${movingRobots} moving • ${chargingRobots} charging • ${idleRobots} standby`}
          icon={<Bot size={18} />}
          trend={!isBackendConnected ? 'OFFLINE' : errorRobots > 0 ? `${errorRobots} FAULT` : 'NOMINAL'}
          trendColor={!isBackendConnected ? 'var(--text-muted)' : errorRobots > 0 ? 'var(--accent-crimson)' : 'var(--accent-emerald)'}
          accentColor="var(--accent-primary)"
          progress={readinessPct}
          onClick={() => setActiveTab('fleets')}
        />
        <MetricCard
          title="Active Missions"
          value={underwayTasks.length}
          subtitle={`${queuedTasks.length} queued • ${completedTasks.length} completed`}
          icon={<Layers size={18} />}
          trend={!isBackendConnected ? 'OFFLINE' : `${tasks.length} TOTAL`}
          trendColor={!isBackendConnected ? 'var(--text-muted)' : 'var(--accent-sky)'}
          accentColor="var(--accent-sky)"
          progress={
            tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0
          }
          onClick={() => setActiveTab('tasks')}
        />
        <MetricCard
          title="Infrastructure"
          value={doorsList.length > 0 ? `${openDoors}/${doorsList.length} Doors` : '0 Doors'}
          subtitle={`${liftsList.length} elevators online`}
          icon={<DoorClosed size={18} />}
          trend={!isBackendConnected ? 'OFFLINE' : 'IOT READY'}
          trendColor={!isBackendConnected ? 'var(--text-muted)' : 'var(--accent-emerald)'}
          accentColor="var(--accent-emerald)"
          onClick={() => setActiveTab('infrastructure')}
        />
        <MetricCard
          title="System Incidents"
          value={unacknowledgedAlerts.length}
          subtitle={`${criticalAlerts.length} critical • ${alerts.length} total logged`}
          icon={<ShieldCheck size={18} />}
          trend={!isBackendConnected ? 'OFFLINE' : criticalAlerts.length > 0 ? 'ACTION REQ' : 'NORMAL'}
          trendColor={!isBackendConnected ? 'var(--text-muted)' : criticalAlerts.length > 0 ? 'var(--accent-crimson)' : 'var(--accent-emerald)'}
          accentColor={criticalAlerts.length > 0 ? 'var(--accent-crimson)' : 'var(--accent-amber)'}
          onClick={() => setActiveTab('alerts')}
        />
      </div>

      {/* Main Operations 2x2 Grid Matrix: Unbreakable Cockpit Layout */}
      <div className="dashboard-layout-grid">
        {/* Cell (Row 1, Col 1): Active Task Dispatcher Stream */}
        <div
          className="glass-panel"
          style={{
            gridColumn: 1,
            gridRow: 1,
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon">
                  <Activity size={17} />
                </div>
                <div>
                  <h2 className="section-title">Active Task Dispatcher Stream</h2>
                  <p className="section-subtitle">
                    Live multi-robot execution progress & phase milestones
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('tasks')}
                className="btn btn-secondary btn-sm"
              >
                <span>Task Center</span>
                <ChevronRight size={14} />
              </button>
            </div>

            {underwayTasks.length === 0 ? (
              <div className="empty-state" style={{ padding: '34px 20px', borderRadius: '12px', background: 'rgba(255,255,255,0.015)', border: '1px dashed var(--border-subtle)' }}>
                <div className="empty-state-icon">
                  <Layers size={22} color="var(--accent-sky)" />
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {isBackendConnected ? 'No Active Missions Underway' : 'Chưa có nhiệm vụ (Backend Offline - Trống)'}
                </div>
                <p style={{ fontSize: '12.5px', maxWidth: '360px' }}>
                  {isBackendConnected
                    ? 'All fleets are currently idle or charging. Dispatch a delivery, patrol, or go-to mission to begin live tracking.'
                    : 'Hệ thống đang ở trạng thái Trống. Khi kết nối Backend Open-RMF, danh sách nhiệm vụ sẽ tự động đồng bộ tại đây.'}
                </p>
                {isBackendConnected && (
                  <button
                    type="button"
                    onClick={() => setIsDispatcherOpen(true)}
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: '6px' }}
                  >
                    <Plus size={14} />
                    <span>Dispatch New Mission</span>
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {underwayTasks.map((task) => {
                  const progress = task.progress ?? 0;
                  const activePhase =
                    task.phases && task.phases[task.active_phase_index ?? 0];
                  return (
                    <div
                      key={task.booking.id}
                      onClick={() => setInspectTaskId(task.booking.id)}
                      style={{
                        padding: '15px 16px',
                        borderRadius: '12px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '11px',
                        cursor: 'pointer',
                        transition: 'all 0.16s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-medium)';
                        e.currentTarget.style.background = 'var(--bg-card-hover)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-subtle)';
                        e.currentTarget.style.background = 'var(--bg-surface-elevated)';
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <span
                            className="mono-telemetry"
                            style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}
                          >
                            {task.booking.id}
                          </span>
                          <span className={`cat-badge cat-${task.category}`}>{task.category}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            Agent:{' '}
                            <strong style={{ color: 'var(--accent-sky)' }}>
                              {task.assigned_to?.name || 'Pending'}
                            </strong>
                          </span>
                          <span className={`status-badge status-${task.status}`}>{task.status}</span>
                        </div>
                      </div>

                      {/* Progress & Phase Step */}
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: '12.5px',
                            marginBottom: '6px',
                            color: 'var(--text-secondary)',
                            gap: '8px',
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            Phase {(task.active_phase_index ?? 0) + 1}/{task.phases?.length || 1}
                            {activePhase?.detail ? ` — ${activePhase.detail}` : ''}
                          </span>
                          <span
                            className="tabular-nums"
                            style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-primary)' }}
                          >
                            {progress}%
                          </span>
                        </div>

                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${progress}%`,
                              background: 'var(--accent-primary)',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Queued & Recent Missions Strip */}
            {recentQueueOrDone.length > 0 && (
              <div style={{ paddingTop: '12px', marginTop: '4px', borderTop: '1px solid var(--border-subtle)' }}>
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
                  Queue & Recent Activity ({queuedTasks.length} Queued)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px' }}>
                  {recentQueueOrDone.map((task) => (
                    <div
                      key={task.booking.id}
                      onClick={() => setInspectTaskId(task.booking.id)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '9px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          className="mono-telemetry"
                          style={{
                            fontSize: '12.5px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {task.booking.id}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {task.category.toUpperCase()} · {task.assigned_to?.name || 'Pool'}
                        </div>
                      </div>
                      <span className={`status-badge status-${task.status}`}>{task.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cell (Row 2, Col 1): Facility Doors & Lifts Snapshot */}
          <div
            className="glass-panel"
            style={{
              gridColumn: 1,
              gridRow: 2,
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon" style={{ color: 'var(--accent-emerald)', borderColor: 'rgba(16, 185, 129, 0.28)', background: 'rgba(16, 185, 129, 0.1)' }}>
                  <ArrowUpDown size={16} />
                </div>
                <div>
                  <h3 className="section-title">Facility Doors &amp; Elevators</h3>
                  <p className="section-subtitle">Quick telemetry &amp; door overrides</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('infrastructure')}
                className="btn btn-secondary btn-sm"
              >
                <span>IoT Hub</span>
                <ChevronRight size={14} />
              </button>
            </div>

            {doorsList.length === 0 && liftsList.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 20px', borderRadius: '12px', background: 'rgba(255,255,255,0.015)', border: '1px dashed var(--border-subtle)' }}>
                <div className="empty-state-icon">
                  <DoorClosed size={22} color="var(--text-muted)" />
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {isBackendConnected ? 'No Doors or Elevators Configured' : 'Chưa có cửa hoặc thang máy (Trống)'}
                </div>
                <p style={{ fontSize: '12.5px', maxWidth: '360px' }}>
                  {isBackendConnected
                    ? 'Tòa nhà hiện tại không có cửa tự động hoặc thang máy được đăng ký.'
                    : 'Backend đang tắt hoặc chưa cấu hình thiết bị IoT hạ tầng.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, Math.min(doorsList.length + liftsList.length, 4))}, minmax(0, 1fr))`, gap: '10px' }}>
                {doorsList.slice(0, 4).map((door) => {
                  const isOpen = door.mode_string === 'open';
                  return (
                    <div
                      key={door.door_name}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: 'var(--bg-surface-elevated)',
                        border: `1px solid ${isOpen ? 'rgba(16, 185, 129, 0.28)' : 'var(--border-subtle)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        minWidth: 0,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        {isOpen ? (
                          <DoorOpen size={15} color="#10B981" />
                        ) : (
                          <DoorClosed size={15} color="#F87171" />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: 600,
                              color: 'var(--text-primary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {door.door_name}
                          </div>
                          <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: isOpen ? '#34D399' : '#FCA5A5' }}>
                            {isOpen ? 'OPEN' : 'CLOSED'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleDoor(door.door_name)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 8px', fontSize: '11.5px', flexShrink: 0 }}
                      >
                        {isOpen ? 'Close' : 'Open'}
                      </button>
                    </div>
                  );
                })}

                {liftsList.slice(0, 2).map((lift) => (
                  <div
                    key={lift.lift_name}
                    onClick={() => setActiveTab('infrastructure')}
                    style={{
                      gridColumn: liftsList.length === 1 ? 'span 4' : 'span 2',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      minWidth: 0,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-medium)';
                      e.currentTarget.style.background = 'var(--bg-card-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-subtle)';
                      e.currentTarget.style.background = 'var(--bg-surface-elevated)';
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{lift.lift_name}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {lift.motion_state.toUpperCase()} · {lift.door_state.toUpperCase()}
                      </div>
                    </div>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {lift.current_floor}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cell (Row 1, Col 2): Robotic Fleet Live Telemetry */}
          <div
            className="glass-panel"
            style={{
              gridColumn: 2,
              gridRow: 1,
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon">
                  <Bot size={17} />
                </div>
                <div>
                  <h2 className="section-title">Robotic Fleet Telemetry</h2>
                  <p className="section-subtitle">Click a unit to focus on Digital Twin</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('fleets')}
                className="btn btn-secondary btn-sm"
              >
                <span>Manage</span>
                <ChevronRight size={14} />
              </button>
            </div>

            {/* Fleet Composition Proportional Bar */}
            {totalRobots > 0 && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    height: '7px',
                    borderRadius: '999px',
                    overflow: 'hidden',
                    background: 'var(--border-subtle)',
                    gap: '2px',
                  }}
                >
                  {movingRobots > 0 && (
                    <div style={{ flex: movingRobots, background: 'var(--accent-sky)', borderRadius: '999px' }} />
                  )}
                  {chargingRobots > 0 && (
                    <div style={{ flex: chargingRobots, background: '#F59E0B', borderRadius: '999px' }} />
                  )}
                  {idleRobots > 0 && (
                    <div style={{ flex: idleRobots, background: '#64748B', borderRadius: '999px' }} />
                  )}
                  {errorRobots > 0 && (
                    <div style={{ flex: errorRobots, background: '#EF4444', borderRadius: '999px' }} />
                  )}
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    fontWeight: 500,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--accent-sky)' }} />
                    Moving ({movingRobots})
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#F59E0B' }} />
                    Charging ({chargingRobots})
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#94A3B8' }} />
                    Standby ({idleRobots})
                  </span>
                  {errorRobots > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#FCA5A5' }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#EF4444' }} />
                      Fault ({errorRobots})
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Robot Telemetry Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {allRobots.length === 0 ? (
                <div className="empty-state" style={{ padding: '34px 20px', borderRadius: '12px', background: 'rgba(255,255,255,0.015)', border: '1px dashed var(--border-subtle)' }}>
                  <div className="empty-state-icon">
                    <Bot size={22} color="var(--accent-sky)" />
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {isBackendConnected ? 'No Robots Connected' : 'Chưa có robot (Backend Offline - Trống)'}
                  </div>
                  <p style={{ fontSize: '12.5px', maxWidth: '360px' }}>
                    {isBackendConnected
                      ? 'Không có robot nào đang kết nối trong các fleet hiện tại.'
                      : 'Backend Open-RMF đang tắt hoặc chưa kết nối fleet adapter. Dữ liệu robot sẽ đồng bộ tại đây khi BE hoạt động.'}
                  </p>
                </div>
              ) : (
                allRobots.map((robot) => {
                  const batteryPercent = Math.round(robot.battery <= 1 ? robot.battery * 100 : robot.battery);
                  const battColor =
                    batteryPercent < 20 ? '#EF4444' : batteryPercent < 50 ? '#F59E0B' : '#10B981';
                  return (
                    <div
                      key={`${robot.fleetName}:${robot.name}`}
                      onClick={() => {
                        setSelectedRobot(robot);
                        setActiveTab('map');
                      }}
                      style={{
                        padding: '11px 13px',
                        borderRadius: '11px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-medium)';
                        e.currentTarget.style.background = 'var(--bg-card-hover)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = 'var(--border-subtle)';
                        e.currentTarget.style.background = 'var(--bg-surface-elevated)';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            background: 'var(--bg-surface-elevated)',
                            border: '1px solid var(--border-subtle)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            color:
                              robot.mode === 'emergency' || robot.mode === 'error'
                                ? '#EF4444'
                                : robot.mode === 'charging'
                                ? '#F59E0B'
                                : 'var(--accent-sky)',
                          }}
                        >
                          <Bot size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '13.5px',
                              fontWeight: 600,
                              color: 'var(--text-primary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {robot.name}
                          </div>
                          <div
                            style={{
                              fontSize: '12px',
                              color: 'var(--text-muted)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          >
                            {robot.location.level_name} · ({robot.location.x.toFixed(1)}, {robot.location.y.toFixed(1)})
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '3px', minWidth: '54px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            {robot.mode === 'charging' ? (
                              <BatteryCharging size={14} color="#F59E0B" />
                            ) : (
                              <Battery size={14} color={battColor} />
                            )}
                            <span
                              className="tabular-nums"
                              style={{
                                fontSize: '12.5px',
                                fontFamily: 'var(--font-mono)',
                                fontWeight: 700,
                                color: 'var(--text-primary)',
                              }}
                            >
                              {batteryPercent}%
                            </span>
                          </div>
                          <div className="progress-track" style={{ width: '48px', height: '3px' }}>
                            <div
                              className="progress-fill"
                              style={{ width: `${batteryPercent}%`, background: battColor }}
                            />
                          </div>
                        </div>

                        <span className={`status-badge status-${robot.mode}`}>{robot.mode}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Cell (Row 2, Col 2): Spatial Deadlock & Mutex Exclusion Monitor */}
          <div
            className="glass-panel"
            style={{
              gridColumn: 2,
              gridRow: 2,
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon" style={{ color: 'var(--accent-amber)', borderColor: 'rgba(245, 158, 11, 0.28)', background: 'rgba(245, 158, 11, 0.1)' }}>
                  <Lock size={16} />
                </div>
                <div>
                  <h3 className="section-title">Spatial Deadlock &amp; Mutex Monitor</h3>
                  <p className="section-subtitle">Real-time RMF corridor lock arbitration</p>
                </div>
              </div>
              <span
                style={{
                  fontSize: '12px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  fontWeight: 600,
                }}
              >
                {mutexGroups.length} zones
              </span>
            </div>

            {mutexGroups.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 20px', borderRadius: '12px', background: 'rgba(255,255,255,0.015)', border: '1px dashed var(--border-subtle)' }}>
                <div className="empty-state-icon">
                  <Unlock size={22} color="var(--accent-emerald)" />
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {isBackendConnected ? 'No Active Mutex Zones' : 'Chưa có khu vực khóa Mutex (Trống)'}
                </div>
                <p style={{ fontSize: '12.5px', maxWidth: '360px' }}>
                  {isBackendConnected
                    ? 'Không có khu vực hành lang độc quyền hoặc tranh chấp không gian nào đang hoạt động.'
                    : 'Backend đang tắt hoặc hệ thống không cấu hình mutex lock.'}
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${Math.max(1, Math.min(mutexGroups.length, 3))}, minmax(0, 1fr))`,
                  gap: '10px',
                }}
              >
                {mutexGroups.map((mg) => {
                  const isLocked = mg.locked_by !== null;
                  return (
                    <div
                      key={mg.name}
                      style={{
                        padding: '11px 13px',
                        borderRadius: '10px',
                        background: isLocked ? 'rgba(245, 158, 11, 0.08)' : 'var(--bg-surface-elevated)',
                        border: `1px solid ${
                          isLocked ? 'rgba(245, 158, 11, 0.34)' : 'var(--border-subtle)'
                        }`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        minWidth: 0,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        <span
                          style={{
                            fontWeight: 600,
                            fontSize: '13px',
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {mg.name}
                        </span>
                        {isLocked ? (
                          <Lock size={13} color="#F59E0B" />
                        ) : (
                          <Unlock size={13} color="#10B981" />
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '12px',
                            fontFamily: 'var(--font-mono)',
                            color: isLocked ? '#FBBF24' : 'var(--accent-emerald)',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {isLocked ? `HELD: ${mg.locked_by}` : 'AVAILABLE'}
                        </span>
                        {mg.waiting_queue.length > 0 && (
                          <span
                            style={{
                              fontSize: '11px',
                              fontFamily: 'var(--font-mono)',
                              padding: '2px 7px',
                              borderRadius: '5px',
                              background: 'rgba(239, 68, 68, 0.18)',
                              color: '#FCA5A5',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                            }}
                          >
                            <Clock size={11} />
                            {mg.waiting_queue.length} queued
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      {/* Modals */}
      <TaskDispatcherModal isOpen={isDispatcherOpen} onClose={() => setIsDispatcherOpen(false)} />
      <TaskInspectorModal taskId={inspectTaskId} onClose={() => setInspectTaskId(null)} />
    </div>
  );
};
