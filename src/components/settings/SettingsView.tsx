import { useState, type FC, type SubmitEvent } from 'react';
import {
  Sliders,
  Server,
  Wifi,
  WifiOff,
  CheckCircle2,
  Save,
  Activity,
  Radio,
  Volume2,
  RotateCcw,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { playAlertChime } from '../../services/sound-alert';

export const SettingsView: FC = () => {
  const { settings, updateSettings, isBackendConnected, buildingMap, fleets } = useFms();

  const [apiUrl, setApiUrl] = useState(settings.apiServerUrl);
  const [trajectoryUrl, setTrajectoryUrl] = useState(settings.trajectoryServerUrl);
  const [simulationMode, setSimulationMode] = useState(settings.simulationMode);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [savedMessage, setSavedMessage] = useState(false);

  const handleSave = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateSettings({
      apiServerUrl: apiUrl,
      trajectoryServerUrl: trajectoryUrl,
      simulationMode,
      soundEnabled,
    });
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2500);
  };

  const totalRobots = fleets.reduce((acc, f) => acc + f.robots.length, 0);

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Sliders size={12} />
            <span>RUNTIME CONFIGURATION</span>
          </div>
          <h2 className="page-title">System Configuration &amp; RMF Endpoints</h2>
          <p className="page-subtitle">
            Manage Open-RMF backend connections, local simulation runtime, and operator sensory preferences
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {savedMessage && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                color: '#34D399',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={16} />
              Configuration saved successfully!
            </span>
          )}

          <button type="submit" form="settings-form" className="btn btn-primary">
            <Save size={15} />
            <span>Save Configuration</span>
          </button>
        </div>
      </div>

      <div className="settings-grid">
        {/* Main Form Column */}
        <form id="settings-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Backend Connectivity */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div className="section-header">
              <div className="section-title-group">
                <div className="section-icon">
                  <Server size={18} />
                </div>
                <div>
                  <h3 className="section-title">RMF Backend &amp; Trajectory Endpoints</h3>
                  <span className="section-subtitle">REST Control Plane &amp; Socket/WebSocket Telemetry</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label
                  htmlFor="rmf-api-url"
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.05em',
                    color: 'var(--text-secondary)',
                    marginBottom: '7px',
                    textTransform: 'uppercase',
                  }}
                >
                  RMF API Server URL (REST + Socket.IO)
                </label>
                <input
                  id="rmf-api-url"
                  type="text"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="http://localhost:8000"
                  className="fms-input"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <span style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '5px', display: 'block' }}>
                  Default Open-RMF API server endpoint configured at port 8000.
                </span>
              </div>

              <div>
                <label
                  htmlFor="rmf-traj-url"
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.05em',
                    color: 'var(--text-secondary)',
                    marginBottom: '7px',
                    textTransform: 'uppercase',
                  }}
                >
                  RMF Trajectory Server WebSocket
                </label>
                <input
                  id="rmf-traj-url"
                  type="text"
                  value={trajectoryUrl}
                  onChange={(e) => setTrajectoryUrl(e.target.value)}
                  placeholder="ws://localhost:8006"
                  className="fms-input"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <span style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '5px', display: 'block' }}>
                  WebSocket stream providing time-indexed conflict-free robot trajectories.
                </span>
              </div>

              {/* Connection Status indicator */}
              <div
                className={`notice-banner ${isBackendConnected ? 'notice-ok' : ''}`}
                style={
                  !isBackendConnected
                    ? {
                        background: simulationMode
                          ? 'rgba(245, 158, 11, 0.1)'
                          : 'rgba(239, 68, 68, 0.1)',
                        border: `1px solid ${
                          simulationMode
                            ? 'rgba(245, 158, 11, 0.32)'
                            : 'rgba(239, 68, 68, 0.32)'
                        }`,
                        color: simulationMode ? '#FDE68A' : '#FCA5A5',
                      }
                    : undefined
                }
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {isBackendConnected ? <Wifi size={17} /> : <WifiOff size={17} />}
                  <span style={{ fontSize: '13px', fontWeight: 500 }}>
                    Connection Status:{' '}
                    <strong>
                      {isBackendConnected
                        ? 'CONNECTED TO BACKEND'
                        : simulationMode
                        ? 'RUNNING LOCAL SIMULATION ENGINE'
                        : 'OFFLINE / WAITING FOR RMF SERVER'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Runtime & Simulation Preferences */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div className="section-header">
              <div className="section-title-group">
                <div
                  className="section-icon"
                  style={{
                    background: 'rgba(139, 92, 246, 0.12)',
                    borderColor: 'rgba(139, 92, 246, 0.3)',
                    color: '#A78BFA',
                  }}
                >
                  <Sliders size={18} />
                </div>
                <div>
                  <h3 className="section-title">Runtime &amp; Sensory Engine</h3>
                  <span className="section-subtitle">Simulation Bridge &amp; Audio Alert Behavior</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                onClick={() => setSimulationMode((prev) => !prev)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  padding: '14px 16px',
                  background: 'rgba(255, 255, 255, 0.025)',
                  border: `1px solid ${
                    simulationMode ? 'rgba(0, 240, 255, 0.25)' : 'var(--border-subtle)'
                  }`,
                  borderRadius: '11px',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '9px',
                      background: 'rgba(0, 240, 255, 0.1)',
                      color: 'var(--accent-cyan)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}
                  >
                    <Radio size={17} />
                  </div>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Enable Realistic Simulation Engine
                    </div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                      Simulates robot movements, battery dynamics, and task execution when ROS2 / RMF server is offline.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={simulationMode}
                  aria-label="Enable Realistic Simulation Engine"
                  className="fms-switch"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSimulationMode((prev) => !prev);
                  }}
                >
                  <span className="fms-switch-thumb" />
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  padding: '14px 16px',
                  background: 'rgba(255, 255, 255, 0.025)',
                  border: `1px solid ${
                    soundEnabled ? 'rgba(0, 240, 255, 0.25)' : 'var(--border-subtle)'
                  }`,
                  borderRadius: '11px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '9px',
                      background: 'rgba(139, 92, 246, 0.12)',
                      color: '#A78BFA',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}
                  >
                    <Volume2 size={17} />
                  </div>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Auditory Alert Chimes
                    </div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                      Play acoustic tones on critical exceptions, safety events, and E-Stop triggers.
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => playAlertChime('critical')}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '11px', padding: '4px 10px' }}
                    title="Test Audio Chime Speaker Output"
                  >
                    <span>Test Tone</span>
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    aria-label="Auditory Alert Chimes"
                    className="fms-switch"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                  >
                    <span className="fms-switch-thumb" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>

        {/* Right Diagnostics Sidebar */}
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="section-header" style={{ marginBottom: '4px' }}>
            <div className="section-title-group">
              <div className="section-icon">
                <Activity size={17} />
              </div>
              <div>
                <h3 className="section-title">Active Runtime Snapshot</h3>
                <span className="section-subtitle">Current session parameters</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { label: 'Building Map', value: buildingMap.name || 'Unnamed Facility' },
              { label: 'Floor Levels', value: `${buildingMap.levels.length} Levels` },
              { label: 'Registered Robots', value: `${totalRobots} Units across ${fleets.length} Fleets` },
              { label: 'Poll / Tick Rate', value: `${settings.refreshIntervalMs} ms` },
              { label: 'Active API Base', value: settings.apiServerUrl || 'Not configured' },
              { label: 'Trajectory Socket', value: settings.trajectoryServerUrl || 'Not configured' },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: '10px 12px',
                  borderRadius: '9px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.05em',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                  }}
                >
                  {item.label}
                </span>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    wordBreak: 'break-all',
                  }}
                >
                  {item.value}
                </span>
              </div>
            ))}
          </div>

          {/* Site Reset Card */}
          <div
            style={{
              padding: '14px',
              borderRadius: '11px',
              background: 'rgba(239, 68, 68, 0.06)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              marginTop: '4px',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#FCA5A5' }}>
                Reset Local Maps &amp; Storage
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                Clear cached building maps, draft coordinates, and reset to standard facility layout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Are you sure you want to clear custom maps and restore defaults?')) {
                  localStorage.removeItem('vntt_fms_custom_building_map');
                  localStorage.removeItem('vntt_fms_settings');
                  window.location.reload();
                }
              }}
              className="btn btn-secondary btn-sm"
              style={{
                borderColor: 'rgba(239, 68, 68, 0.35)',
                color: '#EF4444',
                alignSelf: 'flex-start',
              }}
            >
              <RotateCcw size={13} />
              <span>Restore Factory Defaults</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
