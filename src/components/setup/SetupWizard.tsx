import { useCallback, useEffect, useRef, useState, type FC } from 'react';
import {
  Check,
  RefreshCw,
  Trash2,
  Upload,
  Wand2,
  Map as MapIcon,
  Layers,
  Bot,
  Play,
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit3,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { describeApiError, rmfClient } from '../../services/rmf-client';
import { FleetConfigRecord, NavGraphDetail, RobotRecord } from '../../types/fmsApi';
import { FleetConfigModal } from '../fleets/FleetConfigModal';
import { RobotModal } from '../fleets/RobotModal';

const STEPS = [
  { label: 'Current state', desc: 'Inspect active deployment' },
  { label: 'Map', desc: 'Building & nav graphs' },
  { label: 'Fleet', desc: 'Configure fleet adapters' },
  { label: 'Robot', desc: 'Bind physical or sim bots' },
  { label: 'Run a test', desc: 'Dispatch patrol check' },
];

interface Snapshot {
  mapName: string;
  mapLevels: string[];
  graphs: NavGraphDetail[];
  fleets: FleetConfigRecord[];
  robots: RobotRecord[];
  reported: string[];
}

interface TestRun {
  fleet: string;
  robot: string;
  startedAt: number;
}

const EMPTY: Snapshot = { mapName: '', mapLevels: [], graphs: [], fleets: [], robots: [], reported: [] };

export const SetupWizard: FC = () => {
  const { setActiveTab } = useFms();
  const [step, setStep] = useState<number>(0);
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [fleetModal, setFleetModal] = useState<{ fleet?: FleetConfigRecord } | null>(null);
  const [robotModal, setRobotModal] = useState<{ robot?: RobotRecord } | null>(null);
  const [testTarget, setTestTarget] = useState<string>('');
  const [testWaypoint, setTestWaypoint] = useState<string>('');
  const [testRun, setTestRun] = useState<TestRun | null>(null);
  const [testStatus, setTestStatus] = useState<string>('');
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const [fleets, robots, graphFiles, building, live] = await Promise.all([
        rmfClient.listFleetConfigs(),
        rmfClient.listRobots(),
        rmfClient.listNavGraphs(),
        rmfClient.getBuildingMap().catch(() => null),
        rmfClient.getFleets().catch(() => []),
      ]);
      const graphs = await Promise.all(graphFiles.map((file) => rmfClient.getNavGraph(file.name)));
      setSnapshot({
        mapName: building?.name ?? '',
        mapLevels: (building?.levels ?? []).map((level) => level.name),
        graphs,
        fleets,
        robots,
        reported: live.flatMap((fleet) => fleet.robots.map((robot) => `${fleet.name}/${robot.name}`)),
      });
      setLoaded(true);
    } catch (e) {
      setNotice({ kind: 'error', text: describeApiError(e) });
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [load]);

  const usableGraphs = snapshot.graphs.filter((graph) => graph.valid && graph.chargers.length > 0);
  const reportedRobots = snapshot.robots.filter((robot) =>
    snapshot.reported.includes(`${robot.fleet_name}/${robot.name}`),
  );
  const gates = [
    loaded,
    usableGraphs.length > 0,
    snapshot.fleets.length > 0,
    snapshot.robots.length > 0,
    true,
  ];

  const testRobot = snapshot.robots.find((robot) => `${robot.fleet_name}/${robot.name}` === testTarget);
  const testFleet = snapshot.fleets.find((fleet) => fleet.name === testRobot?.fleet_name);
  const testGraph = snapshot.graphs.find((graph) => graph.name === testFleet?.config.nav_graph);

  useEffect(() => {
    if (!testTarget && reportedRobots.length > 0) {
      setTestTarget(`${reportedRobots[0].fleet_name}/${reportedRobots[0].name}`);
    }
  }, [reportedRobots, testTarget]);

  useEffect(() => {
    if (testGraph && !testGraph.waypoints.includes(testWaypoint)) {
      setTestWaypoint(testGraph.waypoints[0] ?? '');
    }
  }, [testGraph, testWaypoint]);

  useEffect(() => {
    if (!testRun) return;
    const timer = setInterval(async () => {
      try {
        const tasks = await rmfClient.getTasks();
        const task = tasks.find(
          (item) =>
            (item.booking.unix_millis_request_time ?? 0) >= testRun.startedAt - 5000 &&
            item.assigned_to?.name === testRun.robot &&
            item.assigned_to?.group === testRun.fleet,
        );
        if (task) setTestStatus(task.status);
      } catch {
        setTestStatus('unknown');
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [testRun]);

  const fail = (e: unknown) => setNotice({ kind: 'error', text: describeApiError(e) });

  const saved = (text: string) => {
    setNotice({ kind: 'ok', text });
    void load();
  };

  const reset = async () => {
    if (
      !window.confirm(
        'Delete every robot and every fleet? Their adapters stop and the task history stays. The building map is kept until you upload a new one.',
      )
    )
      return;
    setBusy(true);
    try {
      for (const robot of snapshot.robots) await rmfClient.deleteRobot(robot.fleet_name, robot.name);
      for (const fleet of snapshot.fleets) await rmfClient.deleteFleetConfig(fleet.name);
      setTestTarget('');
      setTestRun(null);
      setTestStatus('');
      saved('All robots and fleets deleted.');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const response = await rmfClient.uploadBuildingMap(file, file.name);
      const graphs: string[] = response?.data?.nav_graphs ?? [];
      saved(`Map uploaded. Nav graphs: ${graphs.join(', ') || 'none'}.`);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const sendTest = async () => {
    if (!testRobot || !testWaypoint) return;
    setBusy(true);
    setTestStatus('');
    try {
      const startedAt = Date.now();
      const response = await rmfClient.dispatchRobotTask({
        robot: testRobot.name,
        fleet: testRobot.fleet_name,
        category: 'patrol',
        description: { places: [testWaypoint], rounds: 1 },
      });
      if (!response || response.success === false) throw new Error('Task rejected by server');
      setTestRun({ fleet: testRobot.fleet_name, robot: testRobot.name, startedAt });
      setTestStatus('queued');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Wand2 size={12} />
            <span>SITE COMMISSIONING WORKFLOW</span>
          </div>
          <h2 className="page-title">Deployment &amp; Setup Wizard</h2>
          <p className="page-subtitle">
            From an empty site to a robot that runs a task: map, fleet, robot, test. Each step unlocks the next once verified by the API.
          </p>
        </div>

        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}>
          <RefreshCw size={13} />
          <span>Refresh State</span>
        </button>
      </div>

      {/* 5-Step Commissioning Stepper */}
      <div className="glass-panel" style={{ padding: '14px 16px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '10px',
          }}
        >
          {STEPS.map((item, index) => {
            const reachable = index <= step || gates.slice(0, index).every(Boolean);
            const isActive = index === step;
            const isDone = index < step && gates[index];

            return (
              <button
                key={item.label}
                type="button"
                disabled={!reachable}
                onClick={() => setStep(index)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '11px',
                  padding: '11px 13px',
                  borderRadius: '11px',
                  border: `1px solid ${
                    isActive
                      ? 'rgba(0, 240, 255, 0.55)'
                      : isDone
                      ? 'rgba(16, 185, 129, 0.35)'
                      : 'var(--border-subtle)'
                  }`,
                  background: isActive
                    ? 'rgba(0, 240, 255, 0.1)'
                    : isDone
                    ? 'rgba(16, 185, 129, 0.06)'
                    : 'var(--bg-surface-elevated)',
                  cursor: reachable ? 'pointer' : 'not-allowed',
                  opacity: reachable ? 1 : 0.45,
                  textAlign: 'left',
                  transition: 'all 0.18s ease',
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    flexShrink: 0,
                    background: isActive
                      ? 'var(--accent-cyan)'
                      : isDone
                      ? 'rgba(16, 185, 129, 0.2)'
                      : 'rgba(148, 163, 184, 0.14)',
                    color: isActive ? '#050811' : isDone ? '#34D399' : '#FFFFFF',
                  }}
                >
                  {isDone ? <Check size={14} /> : index + 1}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 700,
                      color: isActive ? '#FFFFFF' : isDone ? '#6EE7B7' : 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.label}
                  </div>
                  <div
                    style={{
                      fontSize: '10.5px',
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notice Banner */}
      {notice && (
        <div
          className={`notice-banner ${notice.kind === 'ok' ? 'notice-ok' : 'notice-error'}`}
          onClick={() => setNotice(null)}
          style={{ cursor: 'pointer' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {notice.kind === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{notice.text}</span>
          </div>
          <span style={{ fontSize: '11px', opacity: 0.75 }}>Click to dismiss</span>
        </div>
      )}

      {/* Main Step Card */}
      <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {step === 0 && (
          <>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon">
                  <Wand2 size={17} />
                </div>
                <div>
                  <h3 className="section-title">Step 1 — Site &amp; Runtime Readiness</h3>
                  <span className="section-subtitle">Current active deployment registered on Open-RMF backend</span>
                </div>
              </div>
            </div>

            <div className="three-col-grid">
              <div
                style={{
                  padding: '16px',
                  borderRadius: '11px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Building Map
                </div>
                <div
                  style={{
                    fontSize: '18px',
                    fontWeight: 700,
                    marginTop: '6px',
                    color: snapshot.mapName ? '#34D399' : '#FBBF24',
                  }}
                >
                  {snapshot.mapName || 'None Uploaded'}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {snapshot.mapName ? `Levels: ${snapshot.mapLevels.join(', ')}` : 'Upload map ZIP in Step 2'}
                </div>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: '11px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Configured Fleets
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, marginTop: '6px', color: 'var(--text-primary)' }}>
                  {snapshot.fleets.length} {snapshot.fleets.length === 1 ? 'Fleet' : 'Fleets'}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {snapshot.fleets.map((f) => f.name).join(', ') || 'No fleet configured'}
                </div>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: '11px',
                  background: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Bound Robots
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, marginTop: '6px', color: 'var(--text-primary)' }}>
                  {snapshot.robots.length} {snapshot.robots.length === 1 ? 'Robot' : 'Robots'}
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {snapshot.robots.map((r) => `${r.fleet_name}/${r.name}`).join(', ') || 'No robot bound'}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '13px 16px',
                borderRadius: '10px',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '640px' }}>
                The API keeps one building map at a time. Uploading a new map replaces it, so fleets and robots built for the previous map must be removed first.
              </span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={busy || (snapshot.fleets.length === 0 && snapshot.robots.length === 0)}
                onClick={() => void reset()}
              >
                <Trash2 size={13} />
                <span>Delete all robots and fleets</span>
              </button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon">
                  <MapIcon size={17} />
                </div>
                <div>
                  <h3 className="section-title">Step 2 — Building Map &amp; Nav Graphs</h3>
                  <span className="section-subtitle">
                    Current map: <strong style={{ color: 'var(--text-primary)' }}>{snapshot.mapName || 'none'}</strong>
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setActiveTab('traffic-editor')}
                >
                  Draw or edit in Traffic Editor
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => fileInput.current?.click()}
                >
                  <Upload size={13} />
                  <span>Upload a map zip</span>
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  aria-label="Upload map package zip file"
                  accept=".zip"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void upload(file);
                  }}
                />
              </div>
            </div>

            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              In the Traffic Editor, save/publish the map and return here. Or upload a ZIP archive containing one{' '}
              <code>*.building.yaml</code> and its floorplan images.
            </p>

            <div>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  letterSpacing: '0.06em',
                  color: 'var(--text-secondary)',
                  textTransform: 'uppercase',
                  marginBottom: '10px',
                }}
              >
                Generated Nav Graphs (usable requires valid geometry &amp; ≥1 charger)
              </div>

              {snapshot.graphs.length === 0 ? (
                <div className="empty-state" style={{ padding: '26px', border: '1px dashed var(--border-subtle)', borderRadius: '10px' }}>
                  <span style={{ fontSize: '12.5px', color: 'var(--accent-amber)' }}>
                    No navigation graphs detected yet.
                  </span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {snapshot.graphs.map((graph) => {
                    const usable = graph.valid && graph.chargers.length > 0;
                    return (
                      <div
                        key={graph.name}
                        style={{
                          padding: '13px 16px',
                          borderRadius: '10px',
                          background: usable ? 'rgba(16, 185, 129, 0.05)' : 'rgba(245, 158, 11, 0.05)',
                          border: `1px solid ${usable ? 'rgba(16, 185, 129, 0.28)' : 'rgba(245, 158, 11, 0.28)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '12px',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {graph.name}
                            </span>
                            <span className={`status-badge ${usable ? 'status-completed' : 'status-charging'}`}>
                              {graph.valid ? (usable ? 'Usable' : 'No Charger') : 'Invalid'}
                            </span>
                          </div>
                          {!graph.valid && graph.error && (
                            <div style={{ fontSize: '11.5px', color: '#FCA5A5', marginTop: '4px' }}>
                              {graph.error}
                            </div>
                          )}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            gap: '14px',
                            flexWrap: 'wrap',
                            fontSize: '11.5px',
                            fontFamily: 'var(--font-mono)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <span>Levels: {graph.levels.join(', ')}</span>
                          <span>Waypoints: {graph.waypoints.length}</span>
                          <span>Chargers: {graph.chargers.join(', ') || 'none'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon">
                  <Layers size={17} />
                </div>
                <div>
                  <h3 className="section-title">Step 3 — Fleet Adapter Setup</h3>
                  <span className="section-subtitle">
                    Map each fleet to a usable navigation graph and coordinate transform
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setFleetModal({})}
                disabled={usableGraphs.length === 0}
              >
                <Plus size={14} />
                <span>Add fleet</span>
              </button>
            </div>

            {snapshot.fleets.length === 0 ? (
              <div className="empty-state" style={{ padding: '28px', border: '1px dashed var(--border-subtle)', borderRadius: '10px' }}>
                <span style={{ fontSize: '13px', color: 'var(--accent-amber)' }}>
                  No fleet configured yet. Click Add fleet to create your first adapter.
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {snapshot.fleets.map((fleet) => {
                  const isRunning = fleet.status?.state === 'running';
                  return (
                    <div
                      key={fleet.name}
                      style={{
                        padding: '13px 16px',
                        borderRadius: '10px',
                        background: 'var(--bg-surface-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {fleet.name}
                          </span>
                          <span className={`status-badge ${isRunning ? 'status-completed' : 'status-charging'}`}>
                            {fleet.status?.state ?? 'unknown'}
                          </span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '3px' }}>
                          Nav Graph: <strong style={{ color: 'var(--text-secondary)' }}>{fleet.config.nav_graph}</strong>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setFleetModal({ fleet })}
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              <code>reference_coordinates</code> maps RMF map points to robot coordinate points. Identity values are only valid when both coordinate frames share the exact same origin.
            </p>
          </>
        )}

        {step === 3 && (
          <>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon">
                  <Bot size={17} />
                </div>
                <div>
                  <h3 className="section-title">Step 4 — Robot Registration</h3>
                  <span className="section-subtitle">
                    Bind robot endpoints &amp; verify live heartbeat reporting to Open-RMF
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setRobotModal({})}
                disabled={snapshot.fleets.length === 0}
              >
                <Plus size={14} />
                <span>Add robot</span>
              </button>
            </div>

            {snapshot.robots.length === 0 ? (
              <div className="empty-state" style={{ padding: '28px', border: '1px dashed var(--border-subtle)', borderRadius: '10px' }}>
                <span style={{ fontSize: '13px', color: 'var(--accent-amber)' }}>
                  No robot registered yet.
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {snapshot.robots.map((robot) => {
                  const reported = snapshot.reported.includes(`${robot.fleet_name}/${robot.name}`);
                  return (
                    <div
                      key={`${robot.fleet_name}/${robot.name}`}
                      style={{
                        padding: '13px 16px',
                        borderRadius: '10px',
                        background: 'var(--bg-surface-elevated)',
                        border: `1px solid ${reported ? 'rgba(16, 185, 129, 0.25)' : 'var(--border-subtle)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {robot.fleet_name}/{robot.name}
                          </span>
                          <span className={`status-badge ${reported ? 'status-completed' : 'status-charging'}`}>
                            {reported ? 'reporting pose to RMF' : 'waiting for first report'}
                          </span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px', fontFamily: 'var(--font-mono)' }}>
                          charger: {robot.charger} • {String(robot.robot_api.base_url ?? '')}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setRobotModal({ robot })}
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              After adding a robot, wait until it switches to <strong>reporting pose to RMF</strong>. Editing a robot restarts the adapter of its fleet.
            </p>
          </>
        )}

        {step === 4 && (
          <>
            <div className="section-header" style={{ marginBottom: 0 }}>
              <div className="section-title-group">
                <div className="section-icon">
                  <Play size={17} />
                </div>
                <div>
                  <h3 className="section-title">Step 5 — Run Integration Patrol Test</h3>
                  <span className="section-subtitle">
                    Dispatch a single-waypoint patrol mission to verify end-to-end execution
                  </span>
                </div>
              </div>
            </div>

            {reportedRobots.length === 0 ? (
              <div className="notice-banner" style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', color: '#FDE68A' }}>
                No robot is reporting to RMF yet. Go back to the Robot step and wait for it to report telemetry.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '560px' }}>
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 700,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-secondary)',
                      marginBottom: '6px',
                      textTransform: 'uppercase',
                    }}
                  >
                    Target Robot
                  </label>
                  <select
                    className="fms-select"
                    aria-label="Target test robot"
                    value={testTarget}
                    onChange={(e) => setTestTarget(e.target.value)}
                  >
                    {reportedRobots.map((robot) => (
                      <option key={`${robot.fleet_name}/${robot.name}`} value={`${robot.fleet_name}/${robot.name}`}>
                        {robot.fleet_name}/{robot.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '11px',
                      fontWeight: 700,
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--text-secondary)',
                      marginBottom: '6px',
                      textTransform: 'uppercase',
                    }}
                  >
                    Go to Waypoint
                  </label>
                  <select
                    className="fms-select"
                    aria-label="Target test waypoint"
                    value={testWaypoint}
                    onChange={(e) => setTestWaypoint(e.target.value)}
                  >
                    {(testGraph?.waypoints ?? []).map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy || !testWaypoint}
                    onClick={() => void sendTest()}
                  >
                    <Play size={14} />
                    <span>Send robot</span>
                  </button>

                  {testStatus && (
                    <span
                      className={`status-badge ${
                        testStatus === 'completed'
                          ? 'status-completed'
                          : testStatus === 'failed' || testStatus === 'canceled'
                          ? 'status-failed'
                          : 'status-underway'
                      }`}
                    >
                      Task: {testStatus}
                    </span>
                  )}
                </div>

                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Sent as a patrol task with one waypoint destination and one round.
                </span>
              </div>
            )}
          </>
        )}

        {/* Footer Wizard Navigation */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            className="btn btn-secondary"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            <ChevronLeft size={15} />
            <span>Back</span>
          </button>

          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Step {step + 1} / {STEPS.length}
          </span>

          <button
            type="button"
            className="btn btn-primary"
            disabled={step === STEPS.length - 1 || !gates[step]}
            onClick={() => setStep(step + 1)}
          >
            <span>Next</span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {fleetModal && (
        <FleetConfigModal fleet={fleetModal.fleet} onClose={() => setFleetModal(null)} onSaved={saved} />
      )}
      {robotModal && (
        <RobotModal
          robot={robotModal.robot}
          fleets={snapshot.fleets}
          onClose={() => setRobotModal(null)}
          onSaved={saved}
        />
      )}
    </div>
  );
};
