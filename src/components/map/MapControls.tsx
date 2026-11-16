import { useState, type FC } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  SlidersHorizontal,
  Navigation,
  Layers,
} from 'lucide-react';
import { MapLayerConfig } from '../../types/fms';

interface MapControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  layers: MapLayerConfig;
  onToggleLayer: (layer: keyof MapLayerConfig) => void;
  floors: string[];
  activeFloor: string;
  onSelectFloor: (floor: string) => void;
  followingRobot: string | null;
  onCancelFollow: () => void;
}

export const MapControls: FC<MapControlsProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetView,
  layers,
  onToggleLayer,
  floors,
  activeFloor,
  onSelectFloor,
  followingRobot,
  onCancelFollow,
}) => {
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  return (
    <>
      {/* Floor Level Switcher HUD */}
      <div
        className="hud-panel"
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px',
          zIndex: 10,
          maxWidth: 'calc(100vw - 420px)',
          overflowX: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '0 8px',
            color: 'var(--text-muted)',
            fontSize: '11.5px',
            fontWeight: 700,
            fontFamily: 'var(--font-mono)',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
          }}
        >
          <Layers size={13} color="var(--accent-cyan)" />
          <span>LVL</span>
        </div>

        {floors.map((floor) => {
          const isActive = floor === activeFloor;
          return (
            <button
              key={floor}
              type="button"
              onClick={() => onSelectFloor(floor)}
              className={`pill-tab ${isActive ? 'active' : ''}`}
              style={{ padding: '6px 13px', fontSize: '13px' }}
            >
              {floor}
            </button>
          );
        })}
      </div>

      {/* Robot Follow HUD indicator */}
      {followingRobot && (
        <div
          className="hud-panel"
          style={{
            position: 'absolute',
            top: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(0, 240, 255, 0.14)',
            borderColor: 'rgba(0, 240, 255, 0.45)',
            padding: '6px 14px',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: 600,
            color: '#67E8F9',
            zIndex: 10,
          }}
        >
          <Navigation size={14} />
          <span>Tracking: {followingRobot}</span>
          <button
            type="button"
            onClick={onCancelFollow}
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '999px',
              padding: '2px 9px',
              color: '#FFFFFF',
              cursor: 'pointer',
              marginLeft: '4px',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            Unlock
          </button>
        </div>
      )}

      {/* Map Tools on the top right */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          right: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          zIndex: 10,
        }}
      >
        <div
          className="hud-panel"
          style={{
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <button
            type="button"
            onClick={onZoomIn}
            className="btn btn-ghost"
            title="Zoom In"
            style={{ borderRadius: 0, padding: '10px' }}
          >
            <ZoomIn size={16} />
          </button>
          <div style={{ height: '1px', background: 'var(--border-subtle)' }} />
          <button
            type="button"
            onClick={onZoomOut}
            className="btn btn-ghost"
            title="Zoom Out"
            style={{ borderRadius: 0, padding: '10px' }}
          >
            <ZoomOut size={16} />
          </button>
          <div style={{ height: '1px', background: 'var(--border-subtle)' }} />
          <button
            type="button"
            onClick={onResetView}
            className="btn btn-ghost"
            title="Reset View"
            style={{ borderRadius: 0, padding: '10px' }}
          >
            <Maximize2 size={16} />
          </button>
        </div>

        {/* Layers Filter Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className="hud-panel"
            style={{
              padding: '10px',
              width: '38px',
              height: '38px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: showLayerMenu ? 'var(--accent-cyan)' : 'var(--text-primary)',
              background: showLayerMenu ? 'rgba(0, 240, 255, 0.16)' : undefined,
              borderColor: showLayerMenu ? 'rgba(0, 240, 255, 0.5)' : undefined,
            }}
            title="Toggle Map Layers"
          >
            <SlidersHorizontal size={16} />
          </button>

          {showLayerMenu && (
            <div
              className="hud-panel"
              style={{
                position: 'absolute',
                top: '0',
                right: '48px',
                width: '215px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '9px',
                zIndex: 30,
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
                  paddingBottom: '6px',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                Map Layers
              </div>

              {(
                [
                  ['showRobots', 'Robots'],
                  ['showTrajectories', 'Trajectories'],
                  ['showLanes', 'Nav Lanes'],
                  ['showWaypoints', 'Waypoints'],
                  ['showDoors', 'Doors'],
                  ['showLifts', 'Elevators'],
                  ['showWalls', 'Walls'],
                  ['showLabels', 'Labels'],
                  ['showGrid', 'Grid'],
                  ['darkFloorplan', 'Dark Floorplan'],
                ] as const
              ).map(([key, label]) => (
                <div
                  key={key}
                  onClick={() => onToggleLayer(key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    color: layers[key] ? 'var(--text-primary)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  <span>{label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={layers[key]}
                    aria-label={label}
                    className="fms-switch"
                    style={{ width: '36px', height: '20px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLayer(key);
                    }}
                  >
                    <span
                      className="fms-switch-thumb"
                      style={{
                        width: '14px',
                        height: '14px',
                        transform: layers[key] ? 'translateX(16px)' : 'translateX(0)',
                      }}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Zoom scale info bottom right */}
      <div
        className="hud-panel"
        style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          padding: '5px 11px',
          borderRadius: '8px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          color: 'var(--text-secondary)',
          pointerEvents: 'none',
        }}
      >
        Scale: <strong style={{ color: '#FFFFFF' }}>{Math.round(zoom * 100)}%</strong>
      </div>
    </>
  );
};
