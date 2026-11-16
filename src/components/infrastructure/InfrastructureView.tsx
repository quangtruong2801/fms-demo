import { useState, useEffect, type FC, type UIEvent } from 'react';
import {
  DoorClosed,
  DoorOpen,
  ArrowUpDown,
  Lock,
  Unlock,
  Package,
  Cpu,
  Radio,
  ArrowUp,
  ArrowDown,
  Pause,
  Search,
  ChevronDown,
  Loader2,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { MetricCard } from '../dashboard/MetricCard';

export const InfrastructureView: FC = () => {
  const {
    buildingMap,
    doorStates,
    liftStates,
    workcells,
    mutexGroups,
    toggleDoor,
    callLift,
    settings,
    isBackendConnected,
  } = useFms();

  const mapDoors = buildingMap.levels.flatMap((lvl) => lvl.doors);
  const allDoors = Array.from(new Set([...mapDoors.map((door) => door.name), ...Object.keys(doorStates)]))
    .map(
      (name) =>
        mapDoors.find((door) => door.name === name) || {
          name,
          door_type: 1,
          motion_range: 0,
          motion_direction: 1,
          level_name: 'L1',
        },
    );

  const lifts = Array.from(new Set([...buildingMap.lifts.map((lift) => lift.name), ...Object.keys(liftStates)]))
    .map(
      (name) =>
        buildingMap.lifts.find((lift) => lift.name === name) || {
          name,
          levels: liftStates[name]?.available_floors || [],
          doors: [],
        },
    );

  const openDoorsCount = allDoors.filter((d) => doorStates[d.name]?.mode_string === 'open').length;
  const movingLiftsCount = lifts.filter((l) => {
    const m = liftStates[l.name]?.motion_state;
    return m === 'up' || m === 'down';
  }).length;
  const activeWorkcellsCount = workcells.filter((w) => w.state !== 'offline').length;
  const lockedMutexCount = mutexGroups.filter((m) => m.locked_by !== null).length;

  // Lazy load & filter state for Automated Doors
  const [visibleDoorCount, setVisibleDoorCount] = useState<number>(6);
  const [doorSearch, setDoorSearch] = useState<string>('');
  const [selectedFloor, setSelectedFloor] = useState<string>('all');
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  const availableFloors = Array.from(new Set(allDoors.map((d) => d.level_name))).filter(Boolean);

  const filteredDoors = allDoors.filter((door) => {
    const term = doorSearch.toLowerCase().trim();
    const matchesSearch =
      term === '' ||
      door.name.toLowerCase().includes(term) ||
      door.level_name.toLowerCase().includes(term);
    const matchesFloor = selectedFloor === 'all' || door.level_name === selectedFloor;
    return matchesSearch && matchesFloor;
  });

  const displayedDoors = filteredDoors.slice(0, visibleDoorCount);
  const hasMoreDoors = visibleDoorCount < filteredDoors.length;

  useEffect(() => {
    setVisibleDoorCount(6);
  }, [doorSearch, selectedFloor]);

  const handleDoorsScroll = (e: UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop - clientHeight < 60 && hasMoreDoors && !isLoadingMore) {
      setIsLoadingMore(true);
      setTimeout(() => {
        setVisibleDoorCount((prev) => Math.min(prev + 6, filteredDoors.length));
        setIsLoadingMore(false);
      }, 150);
    }
  };

  const handleLoadMore = () => {
    if (!hasMoreDoors || isLoadingMore) return;
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleDoorCount((prev) => Math.min(prev + 6, filteredDoors.length));
      setIsLoadingMore(false);
    }, 150);
  };

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Radio size={12} />
            <span>FACILITY IOT TELEMETRY</span>
          </div>
          <h2 className="page-title">Smart Infrastructure &amp; Facility IoT</h2>
          <p className="page-subtitle">
            Automated Fire/Airlock Doors, Multi-Level Elevators, Workcells &amp; Spatial Mutex Arbitrators
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '7px 12px',
              borderRadius: '9px',
              fontSize: '12px',
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              background: settings.simulationMode ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
              border: `1px solid ${settings.simulationMode ? 'rgba(245, 158, 11, 0.28)' : 'rgba(16, 185, 129, 0.28)'}`,
              color: settings.simulationMode ? '#FCD34D' : '#6EE7B7',
            }}
          >
            {settings.simulationMode ? 'SIMULATED IO BRIDGE' : 'LIVE RMF IO ADAPTER'}
          </span>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="kpi-grid">
        <MetricCard
          title="Automated Doors"
          value={allDoors.length}
          subtitle={`${openDoorsCount} open • ${allDoors.length - openDoorsCount} secured`}
          icon={<DoorOpen size={20} />}
          accentColor="var(--accent-sky)"
        />
        <MetricCard
          title="Multi-Level Lifts"
          value={lifts.length}
          subtitle={movingLiftsCount > 0 ? `${movingLiftsCount} in transit` : 'All cabins parked'}
          icon={<ArrowUpDown size={20} />}
          accentColor="var(--accent-violet)"
        />
        <MetricCard
          title="Workcells Online"
          value={`${activeWorkcellsCount} / ${workcells.length}`}
          subtitle="Dispensers & ingestors"
          icon={<Cpu size={20} />}
          accentColor="var(--accent-emerald)"
        />
        <MetricCard
          title="Mutex Locks Held"
          value={`${lockedMutexCount} / ${mutexGroups.length}`}
          subtitle="Exclusive corridor zones"
          icon={<Lock size={20} />}
          accentColor={lockedMutexCount > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)'}
        />
      </div>

      {/* Grid: Doors Panel & Elevators Panel (Aligned 2-Column Grid) */}
      <div className="two-col-grid">
        {/* Automated Doors Section */}
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column' }}>
          <div className="section-header">
            <div className="section-title-group">
              <div className="section-icon">
                <DoorClosed size={18} />
              </div>
              <div>
                <h3 className="section-title">Automated Doors &amp; AirLocks</h3>
                <span className="section-subtitle">
                  {displayedDoors.length} of {allDoors.length} Connected Access Points shown
                </span>
              </div>
            </div>
            <span
              className="mono-telemetry"
              style={{
                padding: '4px 11px',
                borderRadius: '999px',
                background: openDoorsCount > 0 ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-surface-elevated)',
                border: `1px solid ${openDoorsCount > 0 ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-subtle)'}`,
                color: openDoorsCount > 0 ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              {openDoorsCount} OPEN
            </span>
          </div>

          {/* Quick Filter & Search Bar if many doors */}
          {allDoors.length > 6 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '14px',
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  flex: '1 1 180px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <Search
                  size={14}
                  style={{
                    position: 'absolute',
                    left: '11px',
                    color: 'var(--text-muted)',
                    pointerEvents: 'none',
                  }}
                />
                <input
                  type="text"
                  value={doorSearch}
                  onChange={(e) => setDoorSearch(e.target.value)}
                  placeholder="Filter doors by name or level..."
                  className="fms-input"
                  style={{
                    paddingLeft: '32px',
                    paddingTop: '6px',
                    paddingBottom: '6px',
                    fontSize: '12.5px',
                    borderRadius: '8px',
                    height: '34px',
                    width: '100%',
                  }}
                />
              </div>

              {availableFloors.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setSelectedFloor('all')}
                    className={`btn btn-sm ${selectedFloor === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ padding: '4px 9px', fontSize: '11.5px', height: '34px' }}
                  >
                    All Floors
                  </button>
                  {availableFloors.map((floor) => (
                    <button
                      key={floor}
                      type="button"
                      onClick={() => setSelectedFloor(floor)}
                      className={`btn btn-sm ${selectedFloor === floor ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '4px 9px', fontSize: '11.5px', height: '34px' }}
                    >
                      {floor}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {allDoors.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <div className="empty-state-icon">
                <DoorClosed size={22} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {isBackendConnected ? 'No Automated Doors Registered' : 'Chưa có cửa tự động (Backend Offline - Trống)'}
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {isBackendConnected
                  ? 'Add doors in the Traffic Editor or deploy a building map with door nodes.'
                  : 'Backend Open-RMF đang tắt hoặc chưa cấu hình cửa tự động.'}
              </p>
            </div>
          ) : filteredDoors.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 16px' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                No doors matching &ldquo;{doorSearch}&rdquo; on selected floor.
              </p>
            </div>
          ) : (
            <div
              onScroll={handleDoorsScroll}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: '480px',
                overflowY: 'auto',
                paddingRight: '6px',
              }}
            >
              {displayedDoors.map((door) => {
                const state = doorStates[door.name];
                const mode = state?.mode_string || 'closed';
                const isOpen = mode === 'open';
                const isMoving = mode === 'moving';
                const isOffline = mode === 'offline' || mode === 'unknown';

                const badgeColor = isOpen
                  ? '#34D399'
                  : isMoving
                  ? '#FBBF24'
                  : isOffline
                  ? '#94A3B8'
                  : '#FCA5A5';
                const badgeBg = isOpen
                  ? 'rgba(16, 185, 129, 0.14)'
                  : isMoving
                  ? 'rgba(245, 158, 11, 0.14)'
                  : isOffline
                  ? 'rgba(100, 116, 139, 0.16)'
                  : 'rgba(239, 68, 68, 0.14)';
                const badgeBorder = isOpen
                  ? 'rgba(16, 185, 129, 0.32)'
                  : isMoving
                  ? 'rgba(245, 158, 11, 0.32)'
                  : isOffline
                  ? 'rgba(100, 116, 139, 0.3)'
                  : 'rgba(239, 68, 68, 0.32)';

                return (
                  <div
                    key={door.name}
                    style={{
                      padding: '13px 16px',
                      borderRadius: '11px',
                      background: isOpen
                        ? 'rgba(16, 185, 129, 0.05)'
                        : 'var(--bg-surface-elevated)',
                      border: `1px solid ${isOpen ? 'rgba(16, 185, 129, 0.24)' : 'var(--border-subtle)'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          background: badgeBg,
                          border: `1px solid ${badgeBorder}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: badgeColor,
                          flexShrink: 0,
                        }}
                      >
                        {isOpen ? <DoorOpen size={19} /> : <DoorClosed size={19} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {door.name}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Floor <strong style={{ color: 'var(--text-secondary)' }}>{door.level_name}</strong> •{' '}
                          {door.door_type === 1
                            ? 'Single Sliding'
                            : door.door_type === 2
                            ? 'Double Sliding'
                            : 'Swing AirLock'}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          fontFamily: 'var(--font-mono)',
                          letterSpacing: '0.04em',
                          background: badgeBg,
                          color: badgeColor,
                          border: `1px solid ${badgeBorder}`,
                        }}
                      >
                        {mode.toUpperCase()}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleDoor(door.name)}
                        className={`btn btn-sm ${isOpen ? 'btn-secondary' : 'btn-primary'}`}
                      >
                        {isOpen ? 'Close Door' : 'Open Door'}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Lazy loading indicator / trigger */}
              {hasMoreDoors && (
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  style={{
                    padding: '11px',
                    borderRadius: '10px',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px dashed var(--border-subtle)',
                    color: 'var(--text-secondary)',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 size={15} className="spinner" />
                      <span>Loading doors...</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown size={15} />
                      <span>
                        Scroll down or click to load more ({filteredDoors.length - displayedDoors.length} remaining)
                      </span>
                    </>
                  )}
                </button>
              )}

              {!hasMoreDoors && filteredDoors.length > 6 && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '8px 0',
                    fontSize: '11.5px',
                    color: 'var(--text-muted)',
                  }}
                >
                  ✓ All {filteredDoors.length} doors loaded
                </div>
              )}
            </div>
          )}
        </div>

        {/* Elevators & Lifts Section */}
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column' }}>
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
                <ArrowUpDown size={18} />
              </div>
              <div>
                <h3 className="section-title">Multi-Level Elevators</h3>
                <span className="section-subtitle">{lifts.length} Vertical Shafts Monitored</span>
              </div>
            </div>
          </div>

          {lifts.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <div className="empty-state-icon">
                <ArrowUpDown size={22} />
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
                {isBackendConnected ? 'No Elevators Configured' : 'Chưa có thang máy (Backend Offline - Trống)'}
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {isBackendConnected
                  ? 'Multi-floor lifts from your Open-RMF building map will appear here.'
                  : 'Backend Open-RMF đang tắt hoặc sơ đồ không có thang máy.'}
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                maxHeight: '480px',
                overflowY: 'auto',
                paddingRight: '6px',
              }}
            >
              {lifts.map((lift) => {
                const state = liftStates[lift.name];
                const currentFloor = state?.current_floor || lift.levels[0] || 'L1';
                const destinationFloor = state?.destination_floor || currentFloor;
                const motion = state?.motion_state || 'stopped';
                const doorState = state?.door_state || 'closed';
                const isMoving = motion === 'up' || motion === 'down';

                return (
                  <div
                    key={lift.name}
                    style={{
                      padding: '16px 18px',
                      borderRadius: '12px',
                      background: isMoving
                        ? 'rgba(139, 92, 246, 0.08)'
                        : 'var(--bg-surface-elevated)',
                      border: `1px solid ${
                        isMoving ? 'rgba(139, 92, 246, 0.35)' : 'var(--border-subtle)'
                      }`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {lift.name}
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '10px',
                              fontWeight: 700,
                              fontFamily: 'var(--font-mono)',
                              background: isMoving
                                ? 'rgba(0, 240, 255, 0.14)'
                                : 'rgba(148, 163, 184, 0.12)',
                              color: isMoving ? '#38F6FF' : 'var(--text-secondary)',
                              border: `1px solid ${
                                isMoving ? 'rgba(0, 240, 255, 0.3)' : 'rgba(148, 163, 184, 0.2)'
                              }`,
                            }}
                          >
                            {motion === 'up' && <ArrowUp size={10} />}
                            {motion === 'down' && <ArrowDown size={10} />}
                            {motion === 'stopped' && <Pause size={10} />}
                            {motion.toUpperCase()}
                          </span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                          Doors:{' '}
                          <strong
                            style={{
                              color: doorState === 'open' ? '#34D399' : 'var(--text-secondary)',
                            }}
                          >
                            {doorState.toUpperCase()}
                          </strong>
                          {destinationFloor && destinationFloor !== currentFloor && (
                            <>
                              {' '}
                              • Target:{' '}
                              <strong style={{ color: '#C4B5FD' }}>{destinationFloor}</strong>
                            </>
                          )}
                        </div>
                      </div>

                      <div
                        style={{
                          padding: '8px 14px',
                          borderRadius: '10px',
                          background: 'rgba(139, 92, 246, 0.18)',
                          color: '#DDD6FE',
                          border: '1px solid rgba(139, 92, 246, 0.42)',
                          fontSize: '16px',
                          fontWeight: 700,
                          fontFamily: 'var(--font-mono)',
                          textAlign: 'center',
                          minWidth: '58px',
                          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
                        }}
                      >
                        {currentFloor}
                      </div>
                    </div>

                    {/* Lift control is only simulated until the backend exposes a command endpoint. */}
                    {settings.simulationMode ? (
                      <div>
                        <span
                          style={{
                            display: 'block',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            fontFamily: 'var(--font-mono)',
                            letterSpacing: '0.06em',
                            color: 'var(--text-muted)',
                            marginBottom: '8px',
                            textTransform: 'uppercase',
                          }}
                        >
                          Dispatch / Call Lift to Floor
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {lift.levels.map((lvl) => {
                            const isCurrent = currentFloor === lvl;
                            return (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => callLift(lift.name, lvl)}
                                disabled={isCurrent}
                                className={`btn btn-sm ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ flex: '1 1 82px', padding: '8px 10px' }}
                              >
                                Floor {lvl} {isCurrent && '✓'}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          background: 'var(--bg-surface-elevated)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: '11.5px',
                          color: 'var(--text-muted)',
                        }}
                      >
                        Live status from RMF · Lift manual command API is read-only
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Workcells & Mutex Arbitrators Row */}
      <div className="two-col-grid">
        {/* Dispensers & Ingestors */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div className="section-header">
            <div className="section-title-group">
              <div
                className="section-icon"
                style={{
                  background: 'rgba(245, 158, 11, 0.12)',
                  borderColor: 'rgba(245, 158, 11, 0.3)',
                  color: 'var(--accent-amber)',
                }}
              >
                <Package size={17} />
              </div>
              <div>
                <h3 className="section-title">Workcell Dispensers &amp; Ingestors</h3>
                <span className="section-subtitle">{workcells.length} Automated Material Stations</span>
              </div>
            </div>
          </div>

          {workcells.length === 0 ? (
            <div className="empty-state" style={{ padding: '28px 16px' }}>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                {isBackendConnected
                  ? 'No dispensers or ingestors registered in this facility.'
                  : 'Chưa có trạm vật tư / Workcell (Backend Offline - Trống).'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {workcells.map((wc) => {
                const isBusy = wc.state === 'busy';
                const isOffline = wc.state === 'offline';
                const stateLabel = isBusy ? 'BUSY' : isOffline ? 'OFFLINE' : 'READY (IDLE)';
                const stateColor = isBusy ? '#FBBF24' : isOffline ? '#FCA5A5' : '#34D399';
                const stateBg = isBusy
                  ? 'rgba(245, 158, 11, 0.14)'
                  : isOffline
                  ? 'rgba(239, 68, 68, 0.14)'
                  : 'rgba(16, 185, 129, 0.14)';

                return (
                  <div
                    key={wc.guid}
                    style={{
                      padding: '13px 15px',
                      borderRadius: '10px',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {wc.guid}
                      </div>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {wc.category.toUpperCase()} • Level {wc.location_level}
                      </span>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 9px',
                          borderRadius: '999px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          fontFamily: 'var(--font-mono)',
                          background: stateBg,
                          color: stateColor,
                        }}
                      >
                        {stateLabel}
                      </span>
                      {wc.current_payload && (
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                          Payload: <strong style={{ color: 'var(--text-primary)' }}>{wc.current_payload}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Spatial Mutex Arbitration */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div className="section-header">
            <div className="section-title-group">
              <div className="section-icon">
                <Lock size={17} />
              </div>
              <div>
                <h3 className="section-title">Corridor Mutex Locking Groups</h3>
                <span className="section-subtitle">{mutexGroups.length} Contention Arbitration Zones</span>
              </div>
            </div>
          </div>

          {mutexGroups.length === 0 ? (
            <div className="empty-state" style={{ padding: '28px 16px' }}>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                {isBackendConnected
                  ? 'No spatial mutex exclusion groups active.'
                  : 'Chưa có nhóm khóa Mutex không gian (Backend Offline - Trống).'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {mutexGroups.map((mg) => {
                const isLocked = mg.locked_by !== null;
                return (
                  <div
                    key={mg.name}
                    style={{
                      padding: '13px 15px',
                      borderRadius: '10px',
                      background: isLocked
                        ? 'rgba(245, 158, 11, 0.08)'
                        : 'var(--bg-surface-elevated)',
                      border: `1px solid ${
                        isLocked ? 'rgba(245, 158, 11, 0.28)' : 'var(--border-subtle)'
                      }`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: isLocked
                            ? 'rgba(245, 158, 11, 0.14)'
                            : 'rgba(16, 185, 129, 0.12)',
                          color: isLocked ? '#FBBF24' : '#34D399',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isLocked ? <Lock size={15} /> : <Unlock size={15} />}
                      </div>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {mg.name}
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          Exclusive Passageway
                          {mg.waiting_queue.length > 0 && ` • ${mg.waiting_queue.length} queued`}
                        </span>
                      </div>
                    </div>

                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        background: isLocked
                          ? 'rgba(245, 158, 11, 0.14)'
                          : 'rgba(16, 185, 129, 0.12)',
                        color: isLocked ? '#FBBF24' : '#34D399',
                        border: `1px solid ${
                          isLocked ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.26)'
                        }`,
                      }}
                    >
                      {isLocked ? `LOCKED: ${mg.locked_by}` : 'FREE / AVAILABLE'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
