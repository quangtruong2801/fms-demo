import { useState, type FC } from 'react';
import { Bot, Cpu, SlidersHorizontal, BatteryCharging, Activity, Zap } from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { RobotCard } from './RobotCard';
import { FleetManagement } from './FleetManagement';

export const FleetsView: FC = () => {
  const { fleets, isBackendConnected } = useFms();
  const [selectedFleetFilter, setSelectedFleetFilter] = useState<string>('all');
  const [showManagement, setShowManagement] = useState<boolean>(false);

  const filteredFleets =
    selectedFleetFilter === 'all'
      ? fleets
      : fleets.filter((f) => f.name === selectedFleetFilter);

  const allRobots = fleets.flatMap((f) => f.robots);
  const totalRobots = allRobots.length;
  const movingCount = allRobots.filter((r) => r.mode === 'moving').length;
  const chargingCount = allRobots.filter((r) => r.mode === 'charging').length;
  const avgBattery =
    totalRobots > 0
      ? Math.round(
          allRobots.reduce((sum, r) => sum + (r.battery <= 1 ? r.battery * 100 : r.battery), 0) /
            totalRobots,
        )
      : 0;

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Bot size={11} />
            <span>Fleet & Adapter Operations</span>
          </div>
          <h1 className="page-title">Fleets & Robotic Telemetry Hub</h1>
          <p className="page-subtitle">
            Real-time Open-RMF robot adapters, battery dynamics, pose telemetry & commissioning controls
          </p>
        </div>

        <button
          type="button"
          className={showManagement ? 'btn btn-primary' : 'btn btn-secondary'}
          onClick={() => setShowManagement((current) => !current)}
        >
          <SlidersHorizontal size={15} />
          <span>{showManagement ? 'Hide Fleet Registry' : 'Manage Fleets & Robots'}</span>
        </button>
      </div>

      {/* Fleet Summary Metrics Strip */}
      <div className="kpi-grid">
        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Registered Units
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-sans)', color: 'var(--text-primary)', marginTop: '4px' }}>
              {totalRobots}
            </div>
          </div>
          <div className="section-icon">
            <Bot size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Active Navigating
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-sans)', color: 'var(--accent-sky)', marginTop: '4px' }}>
              {movingCount}
            </div>
          </div>
          <div className="section-icon">
            <Activity size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Charging Docked
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-sans)', color: 'var(--accent-amber)', marginTop: '4px' }}>
              {chargingCount}
            </div>
          </div>
          <div className="section-icon" style={{ color: 'var(--accent-amber)', borderColor: 'rgba(245, 158, 11, 0.3)', background: 'rgba(245, 158, 11, 0.1)' }}>
            <BatteryCharging size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Avg Fleet SoC
            </div>
            <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-sans)', color: 'var(--accent-emerald)', marginTop: '4px' }}>
              {avgBattery}%
            </div>
          </div>
          <div className="section-icon" style={{ color: 'var(--accent-emerald)', borderColor: 'rgba(16, 185, 129, 0.3)', background: 'rgba(16, 185, 129, 0.1)' }}>
            <Zap size={18} />
          </div>
        </div>
      </div>

      {/* Fleet Filter Pill Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div className="pill-tabs">
          <button
            type="button"
            onClick={() => setSelectedFleetFilter('all')}
            className={`pill-tab ${selectedFleetFilter === 'all' ? 'active' : ''}`}
          >
            All Fleets ({totalRobots})
          </button>

          {fleets.map((fleet) => (
            <button
              type="button"
              key={fleet.name}
              onClick={() => setSelectedFleetFilter(fleet.name)}
              className={`pill-tab ${selectedFleetFilter === fleet.name ? 'active' : ''}`}
            >
              {fleet.name} ({fleet.robots.length})
            </button>
          ))}
        </div>

        <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {filteredFleets.length} cluster(s) displayed
        </span>
      </div>

      {showManagement && <FleetManagement />}

      {/* Fleets Sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
        {filteredFleets.length === 0 ? (
          <div className="glass-panel empty-state" style={{ padding: '48px 24px' }}>
            <div className="empty-state-icon">
              <Bot size={24} />
            </div>
            <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {fleets.length === 0
                ? isBackendConnected
                  ? 'No Active Fleets Detected'
                  : 'Chưa có dữ liệu Fleet (Backend Offline - Trống)'
                : 'Không có fleet nào phù hợp với bộ lọc'}
            </div>
            <p style={{ fontSize: '12.5px', maxWidth: '380px' }}>
              {fleets.length === 0
                ? isBackendConnected
                  ? 'Open Fleet Management above or launch the Setup Wizard to register your first fleet and robot adapters.'
                  : 'Backend Open-RMF đang tắt hoặc chưa kết nối fleet adapter. Dữ liệu robot sẽ đồng bộ tại đây khi BE hoạt động.'
                : 'Chọn "All Fleets" để xem tất cả các fleet đang có.'}
            </p>
          </div>
        ) : (
          filteredFleets.map((fleet) => {
            const activeInFleet = fleet.robots.filter((r) => r.mode === 'moving').length;
            return (
              <div key={fleet.name} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    paddingBottom: '8px',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="section-icon" style={{ width: '30px', height: '30px', borderRadius: '8px' }}>
                      <Cpu size={15} />
                    </div>
                    <h2 className="section-title" style={{ fontSize: '16px' }}>
                      {fleet.name}
                    </h2>
                    <span
                      style={{
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono)',
                        padding: '2px 9px',
                        borderRadius: '999px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {fleet.robots.length} Units
                    </span>
                    {activeInFleet > 0 && (
                      <span className="status-badge status-moving">{activeInFleet} Moving</span>
                    )}
                  </div>
                </div>

                <div className="fleet-grid">
                  {fleet.robots.map((robot) => (
                    <RobotCard key={robot.name} robot={robot} fleetName={fleet.name} />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
