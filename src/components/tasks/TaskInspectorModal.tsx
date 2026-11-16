import { useEffect, type FC } from 'react';
import { X, CheckCircle, Clock, Ban, Layers } from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { TaskLogEntry } from '../../types/rmf';
import { TaskLogTerminal } from './TaskLogTerminal';

interface TaskInspectorModalProps {
  taskId: string | null;
  onClose: () => void;
}

export const TaskInspectorModal: FC<TaskInspectorModalProps> = ({ taskId, onClose }) => {
  const { tasks, cancelTask } = useFms();

  useEffect(() => {
    if (!taskId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskId, onClose]);

  if (!taskId) return null;

  const task = tasks.find((t) => t.booking.id === taskId);
  if (!task) return null;

  const logs: TaskLogEntry[] = task.phases && task.phases.length > 0
    ? task.phases.map((phase, idx) => ({
        seq: idx + 1,
        timestamp: task.unix_millis_start_time ? task.unix_millis_start_time + idx * 5000 : Date.now(),
        tier: task.status === 'failed' && idx === task.phases!.length - 1 ? 'error' : 'info',
        text: `[Phase ${idx + 1}/${task.phases!.length}] ${phase.detail || phase.category || 'Phase execution'}`,
      }))
    : [
        {
          seq: 1,
          timestamp: task.booking.unix_millis_request_time || task.unix_millis_start_time || Date.now(),
          tier: 'info',
          text: `Task ${taskId} registered with dispatcher. Category: ${task.category}`,
        },
        {
          seq: 2,
          timestamp: task.unix_millis_start_time || Date.now(),
          tier: 'info',
          text: task.assigned_to?.name
            ? `Assigned execution to robot ${task.assigned_to.name} (${task.assigned_to.group || 'fleet'})`
            : 'Pending robot allocation from fleet dispatcher pool',
        },
      ];

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: '760px', maxHeight: '90vh' }}>
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div className="section-icon">
              <Layers size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '15.5px',
                    fontWeight: 700,
                    color: '#FFFFFF',
                  }}
                >
                  Mission Inspector: {task.booking.id}
                </h3>
                <span className={`status-badge status-${task.status}`}>{task.status}</span>
              </div>
              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                Category: <strong style={{ color: 'var(--text-secondary)' }}>{task.category.toUpperCase()}</strong> ·
                Requester: {task.booking.requester || 'Operator'}
              </span>
            </div>
          </div>

          <button type="button" onClick={onClose} className="modal-close-btn" aria-label="Close">
            <X size={17} />
          </button>
        </div>

        {/* Content */}
        <div
          style={{
            padding: '22px 24px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
          }}
        >
          {/* Metadata Cards */}
          <div className="three-col-grid">
            <div
              style={{
                padding: '13px 15px',
                borderRadius: '11px',
                background: 'rgba(255, 255, 255, 0.025)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                ASSIGNED AGENT
              </span>
              <div
                style={{
                  fontSize: '14.5px',
                  fontWeight: 700,
                  color: 'var(--accent-cyan)',
                  marginTop: '4px',
                }}
              >
                {task.assigned_to?.name || 'Unassigned / Pool'}
              </div>
            </div>

            <div
              style={{
                padding: '13px 15px',
                borderRadius: '11px',
                background: 'rgba(255, 255, 255, 0.025)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                COMPLETION
              </span>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginTop: '6px',
                }}
              >
                <div className="progress-track" style={{ flex: 1 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${task.progress || 0}%`,
                      background:
                        task.status === 'completed'
                          ? '#10B981'
                          : 'var(--accent-primary)',
                    }}
                  />
                </div>
                <span
                  className="tabular-nums"
                  style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', fontFamily: 'var(--font-mono)' }}
                >
                  {task.progress || 0}%
                </span>
              </div>
            </div>

            <div
              style={{
                padding: '13px 15px',
                borderRadius: '11px',
                background: 'rgba(255, 255, 255, 0.025)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                STARTED AT
              </span>
              <div
                style={{
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-mono)',
                  marginTop: '4px',
                }}
              >
                {task.unix_millis_start_time
                  ? new Date(task.unix_millis_start_time).toLocaleTimeString()
                  : 'Pending dispatch'}
              </div>
            </div>
          </div>

          {/* Phase Breakdown Timeline */}
          {task.phases && task.phases.length > 0 && (
            <div>
              <h4
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  marginBottom: '10px',
                }}
              >
                Execution Phases & Milestones
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {task.phases.map((phase, idx) => {
                  const isCompleted = phase.status === 'completed';
                  const isUnderway = phase.status === 'underway';
                  return (
                    <div
                      key={phase.id}
                      style={{
                        padding: '12px 15px',
                        borderRadius: '10px',
                        background: isUnderway
                          ? 'rgba(0, 240, 255, 0.07)'
                          : 'rgba(255, 255, 255, 0.02)',
                        border: `1px solid ${
                          isUnderway ? 'rgba(0, 240, 255, 0.32)' : 'var(--border-subtle)'
                        }`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            background: isCompleted
                              ? 'rgba(16, 185, 129, 0.18)'
                              : isUnderway
                              ? 'rgba(37, 99, 235, 0.2)'
                              : 'rgba(255, 255, 255, 0.05)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            color: isCompleted
                              ? '#10B981'
                              : isUnderway
                              ? 'var(--accent-sky)'
                              : 'var(--text-muted)',
                          }}
                        >
                          {isCompleted ? (
                            <CheckCircle size={15} />
                          ) : isUnderway ? (
                            <Clock size={15} />
                          ) : (
                            <span style={{ fontSize: '11px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                              {idx + 1}
                            </span>
                          )}
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF' }}>
                            {phase.detail}
                          </div>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            Phase: {phase.category}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`status-badge status-${phase.status}`}
                        style={{ fontSize: '10px' }}
                      >
                        {phase.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Task STDOUT Terminal */}
          <TaskLogTerminal logs={logs} taskId={task.booking.id} />
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '15px 24px',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface-elevated)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {task.status === 'underway' ? (
            <button
              type="button"
              onClick={() => {
                cancelTask(task.booking.id);
                onClose();
              }}
              className="btn btn-danger btn-sm"
            >
              <Ban size={14} />
              <span>Abort & Cancel Task</span>
            </button>
          ) : (
            <div />
          )}

          <button type="button" onClick={onClose} className="btn btn-secondary">
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
};
