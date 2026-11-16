import { useState, type FC } from 'react';
import { Terminal, Copy, Check } from 'lucide-react';
import { TaskLogEntry } from '../../types/rmf';

interface TaskLogTerminalProps {
  logs: TaskLogEntry[];
  taskId: string;
}

export const TaskLogTerminal: FC<TaskLogTerminalProps> = ({ logs, taskId }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const text = logs
      .map(
        (l) =>
          `[${new Date(l.timestamp).toLocaleTimeString()}] [${l.tier.toUpperCase()}] ${l.text}`,
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '11px',
        overflow: 'hidden',
        border: '1px solid var(--border-subtle)',
        background: '#050810',
      }}
    >
      <div
        style={{
          background: 'rgba(13, 19, 34, 0.95)',
          padding: '9px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border-subtle)',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <div style={{ display: 'flex', gap: '5px', flexShrink: 0 }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#EF4444', opacity: 0.85 }} />
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#F59E0B', opacity: 0.85 }} />
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#10B981', opacity: 0.85 }} />
          </div>
          <Terminal size={13} color="var(--accent-cyan)" style={{ flexShrink: 0 }} />
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            STDOUT // {taskId}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '10px',
              color: 'var(--accent-emerald)',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
            }}
          >
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: 'var(--accent-emerald)',
                animation: 'pulse-dot 1.5s infinite',
              }}
            />
            LIVE
          </span>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleCopy}
              className="btn btn-secondary btn-sm"
              style={{ padding: '3px 8px', fontSize: '10.5px' }}
              title="Copy log stream"
            >
              {copied ? <Check size={11} color="#10B981" /> : <Copy size={11} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="terminal-window" style={{ height: '190px', border: 'none' }}>
        {logs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
            No logs reported for this task yet. Listening for RMF ROS2 log messages...
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.seq} style={{ marginBottom: '6px', lineHeight: 1.45 }}>
              <span style={{ color: 'var(--text-muted)', marginRight: '8px' }}>
                [{new Date(log.timestamp).toLocaleTimeString()}]
              </span>
              <span
                style={{
                  fontWeight: 700,
                  marginRight: '8px',
                  color:
                    log.tier === 'error'
                      ? '#EF4444'
                      : log.tier === 'warn'
                      ? '#F59E0B'
                      : '#38BDF8',
                }}
              >
                [{log.tier.toUpperCase()}]
              </span>
              <span style={{ color: '#E2E8F0' }}>{log.text}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
