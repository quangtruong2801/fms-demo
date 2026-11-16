import { useEffect, type FC } from 'react';
import { AlertOctagon, X, ShieldAlert, Bot, Layers } from 'lucide-react';
import { useFms } from '../../context/FmsContext';

interface EStopModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EStopModal: FC<EStopModalProps> = ({ isOpen, onClose }) => {
  const { triggerEStop, fleets, tasks } = useFms();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalRobots = fleets.reduce((acc, f) => acc + f.robots.length, 0);
  const underwayTasks = tasks.filter((t) => t.status === 'underway').length;

  const handleConfirm = () => {
    triggerEStop();
    onClose();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        style={{
          border: '1px solid rgba(239, 68, 68, 0.5)',
          boxShadow: '0 0 60px rgba(239, 68, 68, 0.25), 0 25px 60px rgba(0, 0, 0, 0.8)',
          maxWidth: '510px',
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid rgba(239, 68, 68, 0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.14) 0%, rgba(239, 68, 68, 0.03) 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertOctagon size={21} color="#EF4444" />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#FCA5A5', letterSpacing: '0.03em' }}>
                CONFIRM EMERGENCY STOP
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Site-wide Fleet Halt & Safety Lockdown
              </p>
            </div>
          </div>

          <button type="button" onClick={onClose} className="modal-close-btn" aria-label="Close">
            <X size={17} />
          </button>
        </div>

        <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '10px',
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              fontSize: '13px',
              color: '#FECACA',
              lineHeight: 1.6,
            }}
          >
            <strong>Warning:</strong> Initiating a Master Emergency Stop broadcasts an immediate halt command to all
            connected robots across every fleet adapter. Active tasks are suspended and facility locks may engage
            fail-safe lockdown state.
          </div>

          {/* Impact Scope Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <Bot size={18} color="#FCA5A5" />
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Robots Affected</div>
                <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#FFFFFF' }}>
                  {totalRobots} units
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <Layers size={18} color="#FCD34D" />
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Active Missions</div>
                <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#FFFFFF' }}>
                  {underwayTasks} underway
                </div>
              </div>
            </div>
          </div>

          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            Confirming will immediately engage the site-wide E-Stop state until an operator manually resets it.
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: '10px',
              marginTop: '4px',
              paddingTop: '14px',
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="btn btn-danger"
              style={{
                background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                color: '#FFFFFF',
                borderColor: '#EF4444',
                fontWeight: 700,
                boxShadow: '0 4px 20px rgba(239, 68, 68, 0.45)',
              }}
            >
              <ShieldAlert size={16} />
              <span>CONFIRM E-STOP</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
