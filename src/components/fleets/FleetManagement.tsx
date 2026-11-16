import { useCallback, useEffect, useState, type FC } from 'react';
import { Plus, RefreshCw, Trash2, Database, Pencil, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { describeApiError, rmfClient } from '../../services/rmf-client';
import { FleetConfigRecord, RobotRecord } from '../../types/fmsApi';
import { FleetConfigModal } from './FleetConfigModal';
import { RobotModal } from './RobotModal';

const STATE_BADGE: Record<string, string> = {
  running: 'status-completed',
  crashed: 'status-emergency',
  waiting_for_nav_graph: 'status-charging',
};

export const FleetManagement: FC = () => {
  const [fleets, setFleets] = useState<FleetConfigRecord[]>([]);
  const [robots, setRobots] = useState<RobotRecord[]>([]);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [fleetModal, setFleetModal] = useState<{ fleet?: FleetConfigRecord } | null>(null);
  const [robotModal, setRobotModal] = useState<{ robot?: RobotRecord } | null>(null);

  const load = useCallback(async () => {
    try {
      const [fleetList, robotList] = await Promise.all([rmfClient.listFleetConfigs(), rmfClient.listRobots()]);
      setFleets(fleetList);
      setRobots(robotList);
    } catch (e) {
      setNotice({ kind: 'error', text: describeApiError(e) });
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  const saved = (text: string) => {
    setNotice({ kind: 'ok', text });
    void load();
  };

  const removeFleet = async (fleet: FleetConfigRecord) => {
    if (!window.confirm(`Delete fleet ${fleet.name}? Its adapter is stopped. Delete its robots first.`)) return;
    try {
      await rmfClient.deleteFleetConfig(fleet.name);
      saved(`Fleet ${fleet.name} deleted.`);
    } catch (e) {
      setNotice({ kind: 'error', text: describeApiError(e) });
    }
  };

  const removeRobot = async (robot: RobotRecord) => {
    if (
      !window.confirm(
        `Delete robot ${robot.name}? The adapter of fleet ${robot.fleet_name} restarts, which interrupts the tasks of every robot in that fleet.`,
      )
    )
      return;
    try {
      await rmfClient.deleteRobot(robot.fleet_name, robot.name);
      saved(`Robot ${robot.name} deleted.`);
    } catch (e) {
      setNotice({ kind: 'error', text: describeApiError(e) });
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="section-header" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
        <div className="section-title-group">
          <div className="section-icon">
            <Database size={16} />
          </div>
          <div>
            <h3 className="section-title">Fleet & Adapter Registry</h3>
            <p className="section-subtitle">
              Fleets and robots persisted in the FMS database. Modifying a robot restarts its fleet adapter.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()}>
            <RefreshCw size={13} />
            <span>Refresh</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setFleetModal({})}>
            <Plus size={13} />
            <span>Add Fleet</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setRobotModal({})}
            disabled={fleets.length === 0}
          >
            <Plus size={13} />
            <span>Add Robot</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className={`notice-banner ${notice.kind === 'error' ? 'notice-error' : 'notice-ok'}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {notice.kind === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', display: 'flex' }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Fleets Table */}
      <div style={{ border: '1px solid var(--border-subtle)', borderRadius: '11px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="fms-table">
            <thead>
              <tr>
                <th>Fleet Cluster</th>
                <th>Nav Graph</th>
                <th>Adapter State</th>
                <th>Robots</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {fleets.length === 0 && (
                <tr>
                  <td style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }} colSpan={5}>
                    No fleets configured in registry yet.
                  </td>
                </tr>
              )}
              {fleets.map((fleet) => {
                const stateStr = fleet.status?.state ?? 'unknown';
                const badgeClass = STATE_BADGE[stateStr] ?? 'status-idle';
                return (
                  <tr key={fleet.name}>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{fleet.name}</td>
                    <td className="mono-telemetry" style={{ color: 'var(--text-secondary)' }}>
                      {fleet.config.nav_graph}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className={`status-badge ${badgeClass}`}>{stateStr}</span>
                        {fleet.status && fleet.status.restarts > 0 && (
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            ({fleet.status.restarts} restarts)
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      {robots.filter((robot) => robot.fleet_name === fleet.name).length}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFleetModal({ fleet })}>
                          <Pencil size={12} />
                          <span>Edit</span>
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeFleet(fleet)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Robots Table */}
      <div style={{ border: '1px solid var(--border-subtle)', borderRadius: '11px', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="fms-table">
            <thead>
              <tr>
                <th>Robot Name</th>
                <th>Fleet</th>
                <th>Charger Waypoint</th>
                <th>Base API URL</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {robots.length === 0 && (
                <tr>
                  <td style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px' }} colSpan={5}>
                    No robots registered yet.
                  </td>
                </tr>
              )}
              {robots.map((robot) => (
                <tr key={`${robot.fleet_name}/${robot.name}`}>
                  <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{robot.name}</td>
                  <td>
                    <span className="cat-badge cat-delivery">{robot.fleet_name}</span>
                  </td>
                  <td className="mono-telemetry">{robot.charger}</td>
                  <td style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                    {String(robot.robot_api.base_url ?? '')}
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRobotModal({ robot })}>
                        <Pencil size={12} />
                        <span>Edit</span>
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeRobot(robot)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {fleetModal && (
        <FleetConfigModal fleet={fleetModal.fleet} onClose={() => setFleetModal(null)} onSaved={saved} />
      )}
      {robotModal && (
        <RobotModal robot={robotModal.robot} fleets={fleets} onClose={() => setRobotModal(null)} onSaved={saved} />
      )}
    </div>
  );
};
