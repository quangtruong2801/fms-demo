import { useState, useEffect, useMemo, useCallback, type CSSProperties, type FC, type SubmitEvent } from 'react';
import {
  X,
  Compass,
  Package,
  Sparkles,
  Navigation,
  Send,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { DispatchTaskFormData } from '../../types/fms';

interface TaskDispatcherModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FALLBACK_WAYPOINTS = [
  'zone_1',
  'zone_2',
  'zone_3',
  'zone_4',
  's08',
  'n08',
  'junction_central_west',
  'junction_central_east',
  'charger_deliveryRobot_0',
  'charger_cleanerBotA_0',
  'charger_deliveryRobot_1',
  'charger_deliveryRobot_2',
  'pantry',
  'lounge',
  'patrol_D1',
  'patrol_D2',
];

export const TaskDispatcherModal: FC<TaskDispatcherModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { fleets, buildingMap, workcells, dispatchNewTask } = useFms();

  const [category, setCategory] = useState<'patrol' | 'delivery' | 'clean' | 'move'>('delivery');
  const [targetAssignment, setTargetAssignment] = useState<string>('');
  const [priority, setPriority] = useState<number>(0);

  const allRobots = useMemo(() => {
    return fleets.flatMap((f) =>
      f.robots.map((r) => ({
        ...r,
        fleetName: f.name,
      })),
    );
  }, [fleets]);

  const allWaypoints = useMemo<string[]>(() => {
    const extracted =
      buildingMap.levels?.flatMap((lvl) =>
        lvl.nav_graphs?.flatMap((g) => [
          ...g.vertices.map((v) => v.name).filter((n): n is string => Boolean(n)),
          ...(g.waypoint_names || []),
        ]) || [],
      ) || [];
    return extracted.length > 0 ? Array.from(new Set(extracted)) : FALLBACK_WAYPOINTS;
  }, [buildingMap]);

  const waypointsByLevel = useMemo(() => {
    const groups: Record<string, string[]> = {};
    buildingMap.levels?.forEach((lvl) => {
      const set = new Set<string>();
      lvl.nav_graphs?.forEach((g) => {
        g.vertices?.forEach((v) => {
          if (v.name) set.add(v.name);
        });
        g.waypoint_names?.forEach((n) => {
          if (n) set.add(n);
        });
      });
      if (set.size > 0) {
        groups[lvl.name] = Array.from(set);
      }
    });
    if (Object.keys(groups).length === 0) {
      groups['L1'] = FALLBACK_WAYPOINTS;
    }
    return groups;
  }, [buildingMap]);

  const findLevelOfWaypoint = useCallback(
    (wpName: string): string | null => {
      for (const [lvl, wps] of Object.entries(waypointsByLevel)) {
        if (wps.includes(wpName)) return lvl;
      }
      return null;
    },
    [waypointsByLevel],
  );

  const availableDispensers = useMemo(() => {
    const list = workcells.filter((w) => w.category === 'dispenser').map((w) => w.guid);
    return list.length > 0 ? list : ['coke_dispenser', 'kitchen_dispenser'];
  }, [workcells]);

  const availableIngestors = useMemo(() => {
    const list = workcells.filter((w) => w.category === 'ingestor').map((w) => w.guid);
    return list.length > 0 ? list : ['coke_ingestor', 'suite_ingestor_L2'];
  }, [workcells]);

  const [patrolWaypoints, setPatrolWaypoints] = useState<string[]>(['patrol_D1', 'patrol_D2']);
  const [rounds, setRounds] = useState<number>(1);

  const [pickupPlace, setPickupPlace] = useState<string>('pantry');
  const [pickupDispenser, setPickupDispenser] = useState<string>('coke_dispenser');
  const [dropoffPlace, setDropoffPlace] = useState<string>('hardware_2');
  const [dropoffIngestor, setDropoffIngestor] = useState<string>('coke_ingestor');
  const [sku, setSku] = useState<string>('coke');
  const [quantity, setQuantity] = useState<number>(1);

  const [cleanZone, setCleanZone] = useState<string>('clean_zone');
  const [destinationWaypoint, setDestinationWaypoint] = useState<string>('pantry');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && allWaypoints.length > 0) {
      setErrorMessage(null);
      setSuccessMessage(null);

      const defPickup = allWaypoints.includes('kitchen')
        ? 'kitchen'
        : allWaypoints.includes('s08')
        ? 's08'
        : allWaypoints.includes('pantry')
        ? 'pantry'
        : allWaypoints[0] || 'kitchen';

      const defDropoff = allWaypoints.includes('L2_master_suite')
        ? 'L2_master_suite'
        : allWaypoints.includes('n13')
        ? 'n13'
        : allWaypoints.includes('zone_4')
        ? 'zone_4'
        : allWaypoints[1] || defPickup;

      const defPatrol: string[] =
        allWaypoints.includes('lobby') && allWaypoints.includes('restaurant')
          ? ['lobby', 'restaurant']
          : allWaypoints.includes('zone_1') && allWaypoints.includes('zone_2')
          ? ['zone_1', 'zone_2']
          : allWaypoints.slice(0, 2).length > 0
          ? allWaypoints.slice(0, 2)
          : [defPickup];

      if (!allWaypoints.includes(pickupPlace)) {
        setPickupPlace(defPickup);
      }
      if (!allWaypoints.includes(dropoffPlace)) {
        setDropoffPlace(defDropoff);
      }
      if (!allWaypoints.includes(destinationWaypoint)) {
        setDestinationWaypoint(defPickup);
      }
      if (cleanZone === 'clean_zone') {
        if (allWaypoints.includes('clean_lobby')) {
          setCleanZone('clean_lobby');
        } else if (allWaypoints.includes('zone_1')) {
          setCleanZone('zone_1');
        }
      }
      if (patrolWaypoints.length === 0 || !allWaypoints.includes(patrolWaypoints[0])) {
        setPatrolWaypoints(defPatrol);
      }
    }
  }, [isOpen, allWaypoints, buildingMap.name]);

  if (!isOpen) return null;

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    // Client-side pre-validations
    if (category === 'delivery') {
      if (!pickupPlace.trim()) {
        setErrorMessage('Please specify a valid pickup waypoint.');
        return;
      }
      if (!dropoffPlace.trim()) {
        setErrorMessage('Please specify a valid dropoff waypoint.');
        return;
      }
      if (pickupPlace.trim() === dropoffPlace.trim()) {
        setErrorMessage('Pickup and dropoff locations cannot be identical.');
        return;
      }
    } else if (category === 'patrol') {
      if (patrolWaypoints.length < 2) {
        setErrorMessage('Patrol mission requires at least 2 distinct waypoints.');
        return;
      }
    } else if (category === 'move') {
      if (!destinationWaypoint.trim()) {
        setErrorMessage('Please specify a destination waypoint.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      let targetFleet: string | undefined = undefined;
      let targetRobot: string | undefined = undefined;

      if (targetAssignment.startsWith('robot:')) {
        const parts = targetAssignment.split(':');
        targetFleet = parts[1];
        targetRobot = parts[2];
      } else if (targetAssignment.startsWith('fleet:')) {
        targetFleet = targetAssignment.replace('fleet:', '');
      }

      const payload: DispatchTaskFormData = {
        category,
        targetFleet,
        targetRobot,
        priority,
        patrolWaypoints,
        rounds,
        pickupPlace,
        pickupDispenser,
        dropoffPlace,
        dropoffIngestor,
        sku,
        quantity,
        cleanZone,
        destinationWaypoint,
      };

      await dispatchNewTask(payload);
      setSuccessMessage('Task dispatched successfully to Open-RMF fleet!');
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err: any) {
      console.error('Task dispatch failed:', err);
      const msg = err?.response?.data?.detail
        ? typeof err.response.data.detail === 'string'
          ? err.response.data.detail
          : JSON.stringify(err.response.data.detail)
        : err?.message || 'Failed to dispatch task to server';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelStyle: CSSProperties = {
    display: 'block',
    fontSize: '10.5px',
    fontWeight: 700,
    fontFamily: 'var(--font-mono)',
    color: 'var(--text-muted)',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: '660px' }}>
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="section-icon">
              <Send size={17} />
            </div>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15.5px', fontWeight: 700, color: '#FFFFFF' }}>
                DISPATCH NEW ROBOT MISSION
              </h3>
              <p style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Submit an Open-RMF task request to the active fleet bidding pool
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="modal-close-btn" aria-label="Close">
            <X size={17} />
          </button>
        </div>

        {/* Mission Type Selector Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            padding: '16px 24px 0',
            gap: '8px',
          }}
        >
          {[
            { id: 'delivery', label: 'Delivery', icon: <Package size={15} /> },
            { id: 'patrol', label: 'Patrol', icon: <Compass size={15} /> },
            { id: 'clean', label: 'Clean', icon: <Sparkles size={15} /> },
            { id: 'move', label: 'Go-To', icon: <Navigation size={15} /> },
          ].map((tab) => {
            const isSelected = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id as any);
                  setErrorMessage(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  padding: '9px 8px',
                  borderRadius: '6px',
                  background: isSelected ? 'var(--bg-surface-elevated)' : 'rgba(255, 255, 255, 0.025)',
                  border: isSelected ? '1px solid var(--border-medium)' : '1px solid var(--border-subtle)',
                  color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Feedback Banners */}
        {errorMessage && (
          <div className="notice-banner notice-error" style={{ margin: '16px 24px 0', justifyContent: 'flex-start' }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <div>
              <strong>Dispatch Failed: </strong>
              <span>{errorMessage}</span>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="notice-banner notice-ok" style={{ margin: '16px 24px 0', justifyContent: 'flex-start' }}>
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          style={{
            padding: '20px 24px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            overflowY: 'auto',
          }}
        >
          {/* Target Fleet Selection */}
          <div className="two-col-grid" style={{ gap: '14px' }}>
            <div>
              <label style={labelStyle}>Target Robot / Fleet Pool</label>
              <select
                className="fms-select"
                aria-label="Target Robot or Fleet Pool"
                value={targetAssignment}
                onChange={(e) => setTargetAssignment(e.target.value)}
              >
                <option value="">Auto-Assign (Open Bidding)</option>

                {allRobots.length > 0 && (
                  <optgroup label="Specific Robots (Direct Assignment)">
                    {allRobots.map((r) => {
                      const modeLabel = r.mode ? r.mode.toUpperCase() : 'IDLE';
                      const batteryLabel =
                        r.battery !== undefined
                          ? `${Math.round(r.battery * (r.battery <= 1 ? 100 : 1))}%`
                          : '';
                      return (
                        <option key={`${r.fleetName}:${r.name}`} value={`robot:${r.fleetName}:${r.name}`}>
                          {r.name} ({r.fleetName} · {modeLabel} {batteryLabel ? `· ${batteryLabel}` : ''})
                        </option>
                      );
                    })}
                  </optgroup>
                )}

                {fleets.length > 0 && (
                  <optgroup label="Fleet Pools (Fleet-Wide Bidding)">
                    {fleets.map((f) => (
                      <option key={f.name} value={`fleet:${f.name}`}>
                        Fleet Pool: {f.name} ({f.robots.length} robots)
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Priority Rank</label>
              <select
                className="fms-select"
                aria-label="Priority Rank"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
              >
                <option value={0}>Standard Priority (Queue 0)</option>
                <option value={1}>High Priority (Preempt Idle)</option>
                <option value={2}>Emergency Priority (Preempt Active)</option>
              </select>
            </div>
          </div>

          {/* Dynamic Inputs based on Category */}
          {category === 'delivery' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px' }}>
                <div>
                  <label style={labelStyle}>Pickup Waypoint</label>
                  <select
                    className="fms-select"
                    aria-label="Pickup Waypoint"
                    value={pickupPlace}
                    onChange={(e) => setPickupPlace(e.target.value)}
                  >
                    {Object.entries(waypointsByLevel).map(([lvl, wps]) => (
                      <optgroup key={lvl} label={`Floor ${lvl}`}>
                        {wps.map((wp) => (
                          <option key={wp} value={wp}>
                            {wp} ({lvl})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Dispenser Handler</label>
                  <select
                    className="fms-select"
                    aria-label="Dispenser Handler"
                    value={pickupDispenser}
                    onChange={(e) => setPickupDispenser(e.target.value)}
                  >
                    {availableDispensers.map((disp) => (
                      <option key={disp} value={disp}>
                        {disp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '14px' }}>
                <div>
                  <label style={labelStyle}>Dropoff Waypoint</label>
                  <select
                    className="fms-select"
                    aria-label="Dropoff Waypoint"
                    value={dropoffPlace}
                    onChange={(e) => setDropoffPlace(e.target.value)}
                  >
                    {Object.entries(waypointsByLevel).map(([lvl, wps]) => (
                      <optgroup key={lvl} label={`Floor ${lvl}`}>
                        {wps.map((wp) => (
                          <option key={wp} value={wp}>
                            {wp} ({lvl})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>Ingestor Handler</label>
                  <select
                    className="fms-select"
                    aria-label="Ingestor Handler"
                    value={dropoffIngestor}
                    onChange={(e) => setDropoffIngestor(e.target.value)}
                  >
                    {availableIngestors.map((ing) => (
                      <option key={ing} value={ing}>
                        {ing}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Route Path & Cross-floor Indicator */}
              {pickupPlace && dropoffPlace && (
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: '8px',
                    background:
                      pickupPlace === dropoffPlace
                        ? 'rgba(239, 68, 68, 0.1)'
                        : 'rgba(0, 240, 255, 0.05)',
                    border: `1px solid ${
                      pickupPlace === dropoffPlace
                        ? 'rgba(239, 68, 68, 0.35)'
                        : 'rgba(0, 240, 255, 0.2)'
                    }`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    fontSize: '11.5px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Route:</span>
                    <strong style={{ color: 'var(--accent-sky)' }}>{pickupPlace}</strong>
                    <span style={{ color: 'var(--text-muted)' }}>➔</span>
                    <strong style={{ color: 'var(--accent-emerald)' }}>{dropoffPlace}</strong>
                  </div>
                  {pickupPlace === dropoffPlace ? (
                    <span style={{ color: '#EF4444', fontWeight: 600 }}>
                      ⚠️ Same point error
                    </span>
                  ) : (
                    (() => {
                      const lPickup = findLevelOfWaypoint(pickupPlace);
                      const lDropoff = findLevelOfWaypoint(dropoffPlace);
                      if (lPickup && lDropoff && lPickup !== lDropoff) {
                        return (
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: '5px',
                              background: 'rgba(139, 92, 246, 0.2)',
                              color: '#DDD6FE',
                              fontSize: '10.5px',
                              fontWeight: 600,
                            }}
                          >
                            Multi-Floor: {lPickup} ➔ {lDropoff} (Lift Required)
                          </span>
                        );
                      }
                      return (
                        <span style={{ color: 'var(--accent-emerald)', fontSize: '10.5px', fontWeight: 600 }}>
                          Same Level: {lPickup || 'Direct'}
                        </span>
                      );
                    })()
                  )}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px' }}>
                <div>
                  <label style={labelStyle}>Payload SKU / Item</label>
                  <input
                    type="text"
                    aria-label="Payload SKU or Item"
                    className="fms-input"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. coke, snack_box, pallet_batch"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  />
                </div>

                <div>
                  <label style={labelStyle}>Quantity</label>
                  <input
                    type="number"
                    aria-label="Payload Quantity"
                    className="fms-input"
                    min={1}
                    max={100}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  />
                </div>
              </div>
            </div>
          )}

          {category === 'patrol' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>Patrol Waypoint Sequence</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {patrolWaypoints.map((wp, index) => (
                    <div key={index} style={{ display: 'flex', gap: '8px' }}>
                      <select
                        className="fms-select"
                        aria-label={`Patrol waypoint step ${index + 1}`}
                        value={wp}
                        onChange={(e) => {
                          const updated = [...patrolWaypoints];
                          updated[index] = e.target.value;
                          setPatrolWaypoints(updated);
                        }}
                        style={{ flex: 1 }}
                      >
                        {allWaypoints.map((w) => (
                          <option key={w} value={w}>
                            Step {index + 1}: {w}
                          </option>
                        ))}
                      </select>
                      {patrolWaypoints.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setPatrolWaypoints(patrolWaypoints.filter((_, i) => i !== index))}
                          className="btn btn-danger btn-sm"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const nextWp = allWaypoints[patrolWaypoints.length % allWaypoints.length] || 'pantry';
                      setPatrolWaypoints([...patrolWaypoints, nextWp]);
                    }}
                    className="btn btn-secondary btn-sm"
                    style={{ alignSelf: 'flex-start', marginTop: '4px' }}
                  >
                    <Plus size={14} />
                    <span>Add Waypoint</span>
                  </button>
                </div>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ ...labelStyle, marginBottom: 0 }}>Patrol Rounds</span>
                  <span className="mono-telemetry" style={{ fontWeight: 700 }}>{rounds}x</span>
                </div>
                <input
                  type="range"
                  aria-label="Patrol Rounds"
                  min={1}
                  max={10}
                  value={rounds}
                  onChange={(e) => setRounds(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                />
              </div>
            </div>
          )}

          {category === 'clean' && (
            <div>
              <label style={labelStyle}>Target Sanitization Zone</label>
              <select className="fms-select" aria-label="Target Sanitization Zone" value={cleanZone} onChange={(e) => setCleanZone(e.target.value)}>
                <option value="zone_1">zone_1 (Concourse North Terminal)</option>
                <option value="zone_2">zone_2 (Central Plaza & Food Court)</option>
                <option value="zone_3">zone_3 (Concourse South Terminal)</option>
                <option value="zone_4">zone_4 (Baggage Claim & Security Gates)</option>
                <option value="clean_zone">clean_zone (Main Hall Sanitization Zone)</option>
              </select>
            </div>
          )}

          {category === 'move' && (
            <div>
              <label style={labelStyle}>Destination Waypoint</label>
              <select
                className="fms-select"
                aria-label="Destination Waypoint"
                value={destinationWaypoint}
                onChange={(e) => setDestinationWaypoint(e.target.value)}
              >
                {Object.entries(waypointsByLevel).map(([lvl, wps]) => (
                  <optgroup key={lvl} label={`Floor ${lvl}`}>
                    {wps.map((wp) => (
                      <option key={wp} value={wp}>
                        {wp} ({lvl})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}

          {/* Form Actions */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '10px',
              marginTop: '6px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn btn-primary">
              <Send size={14} />
              <span>{isSubmitting ? 'Dispatching...' : 'Dispatch Mission'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
