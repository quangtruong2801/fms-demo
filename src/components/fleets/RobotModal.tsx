import { useEffect, useState, type FC, type SubmitEvent } from 'react';
import { createPortal } from 'react-dom';
import { X, Bot, Wifi, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { describeApiError, rmfClient } from '../../services/rmf-client';
import { FleetConfigRecord, RobotRecord } from '../../types/fmsApi';
import { errorBoxStyle, hintStyle, inputStyle, labelStyle } from './formStyles';

interface Props {
  robot?: RobotRecord;
  fleets: FleetConfigRecord[];
  defaultFleet?: string;
  onClose: () => void;
  onSaved: (text: string) => void;
}

export const RobotModal: FC<Props> = ({ robot, fleets, defaultFleet, onClose, onSaved }) => {
  const isEdit = Boolean(robot);
  const [fleetName, setFleetName] = useState<string>(robot?.fleet_name ?? defaultFleet ?? fleets[0]?.name ?? '');
  const [name, setName] = useState<string>(robot?.name ?? '');
  const [charger, setCharger] = useState<string>(robot?.charger ?? '');
  const [baseUrl, setBaseUrl] = useState<string>(String(robot?.robot_api.base_url ?? ''));
  const [secret, setSecret] = useState<string>(String(robot?.robot_api.secret ?? ''));
  const [chargers, setChargers] = useState<string[]>([]);
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [probe, setProbe] = useState<{ reachable: boolean; detail: string } | null>(null);
  const [probing, setProbing] = useState<boolean>(false);

  const navGraph = fleets.find((item) => item.name === fleetName)?.config.nav_graph ?? '';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (!navGraph) {
      setChargers([]);
      return;
    }
    let cancelled = false;
    rmfClient
      .getNavGraph(navGraph)
      .then((graph) => {
        if (!cancelled) setChargers(graph.chargers);
      })
      .catch((e) => {
        if (!cancelled) setError(describeApiError(e));
      });
    return () => {
      cancelled = true;
    };
  }, [navGraph]);

  const testConnection = async () => {
    setProbe(null);
    setProbing(true);
    try {
      setProbe(await rmfClient.testRobot({ base_url: baseUrl.trim(), secret }));
    } catch (e) {
      setProbe({ reachable: false, detail: describeApiError(e) });
    } finally {
      setProbing(false);
    }
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (!fleetName) {
      setError('Pick a fleet first.');
      return;
    }
    if (!name.trim() || !charger || !baseUrl.trim() || !secret) {
      setError('Name, charger, base URL and secret are all required.');
      return;
    }
    const body = {
      charger,
      robot_api: { ...(robot?.robot_api ?? {}), base_url: baseUrl.trim(), secret },
    };

    setSubmitting(true);
    try {
      if (isEdit && robot) {
        await rmfClient.updateRobot(robot.fleet_name, robot.name, body);
        onSaved(`Robot ${robot.name} updated. The adapter of fleet ${robot.fleet_name} restarts to apply it.`);
      } else {
        await rmfClient.createRobot(fleetName, name.trim(), body);
        onSaved(`Robot ${name.trim()} added to fleet ${fleetName}. It shows in Fleets once the robot reports pose and battery.`);
      }
      onClose();
    } catch (e) {
      setError(describeApiError(e));
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="modal-overlay"
      style={{ zIndex: 99999 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        style={{
          maxWidth: '550px',
          border: '1px solid rgba(0, 240, 255, 0.25)',
          boxShadow: '0 0 50px rgba(0, 240, 255, 0.1), 0 25px 60px rgba(0, 0, 0, 0.85)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="section-icon">
              <Bot size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.02em' }}>
                {isEdit ? `EDIT ROBOT: ${robot?.name}` : 'REGISTER NEW ROBOT'}
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Configure robot API endpoint, authentication & charger dock
              </p>
            </div>
          </div>

          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px', overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <label style={labelStyle}>
              Target Fleet
              <select
                style={{ ...inputStyle, opacity: isEdit ? 0.65 : 1 }}
                value={fleetName}
                onChange={(e) => {
                  setFleetName(e.target.value);
                  setCharger('');
                }}
                disabled={isEdit}
              >
                {fleets.length === 0 && <option value="">No fleet available - create one first</option>}
                {fleets.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={labelStyle}>
              Robot Identifier
              <input
                style={{ ...inputStyle, opacity: isEdit ? 0.65 : 1, fontFamily: 'var(--font-mono)' }}
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isEdit}
                placeholder="e.g. sim1 or axbot1"
              />
            </label>
          </div>

          <label style={labelStyle}>
            Home Charger Waypoint
            <select style={inputStyle} value={charger} onChange={(e) => setCharger(e.target.value)}>
              <option value="">Select designated charger waypoint...</option>
              {chargers.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              {charger && !chargers.includes(charger) && <option value={charger}>{charger}</option>}
            </select>
            <span style={hintStyle}>Charger locations parsed from {navGraph || 'assigned nav graph'}</span>
          </label>

          <label style={labelStyle}>
            Robot REST API Base URL
            <input
              style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="http://192.168.25.25:8090"
            />
          </label>

          <label style={labelStyle}>
            Robot Secret Key
            <input
              style={inputStyle}
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              autoComplete="off"
              placeholder="Enter robot API secret"
            />
            <span style={hintStyle}>Stored securely in the FMS backend database.</span>
          </label>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void testConnection()}
              disabled={probing || !baseUrl.trim()}
            >
              <Wifi size={13} />
              <span>{probing ? 'Testing Connection...' : 'Test Connection'}</span>
            </button>
            {probe && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  color: probe.reachable ? '#34D399' : '#FCA5A5',
                }}
              >
                {probe.reachable ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                <span>{probe.detail}</span>
              </span>
            )}
          </div>

          {error && <div style={errorBoxStyle}>{error}</div>}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              marginTop: '6px',
              paddingTop: '14px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Save size={14} />
              <span>{submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Robot'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};
