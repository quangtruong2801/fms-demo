import { useState, useMemo, type FC } from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  Check,
  CheckCheck,
  Trash2,
  Volume2,
  ShieldCheck,
  Bell,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { MetricCard } from '../dashboard/MetricCard';
import { playAlertChime } from '../../services/sound-alert';

export const AlertsView: FC = () => {
  const { alerts, acknowledgeAlert, dismissAlert, isBackendConnected } = useFms();
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;
  const warningCount = alerts.filter((a) => a.severity === 'warning').length;
  const infoCount = alerts.filter((a) => a.severity === 'info').length;
  const unackAlerts = alerts.filter((a) => !a.acknowledged);

  const filteredAlerts = useMemo(() => {
    return alerts.filter(
      (a) => severityFilter === 'all' || a.severity === severityFilter,
    );
  }, [alerts, severityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAlerts.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedAlerts = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * pageSize;
    return filteredAlerts.slice(startIdx, startIdx + pageSize);
  }, [filteredAlerts, safeCurrentPage, pageSize]);

  const handleFilterChange = (filterId: string) => {
    setSeverityFilter(filterId);
    setCurrentPage(1);
  };

  const playChime = () => {
    playAlertChime(criticalCount > 0 ? 'critical' : 'warning');
  };

  const handleAcknowledgeAll = () => {
    unackAlerts.forEach((a) => acknowledgeAlert(a.id));
  };

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <Bell size={12} />
            <span>INCIDENT &amp; SAFETY LOG</span>
          </div>
          <h2 className="page-title">Alerts, Incidents &amp; Safety Center</h2>
          <p className="page-subtitle">
            Real-time delivery alerts, obstacle flags, E-Stop history, and robot safety exceptions
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {unackAlerts.length > 0 && (
            <button
              type="button"
              onClick={handleAcknowledgeAll}
              className="btn btn-primary btn-sm"
            >
              <CheckCheck size={14} />
              <span>Acknowledge All ({unackAlerts.length})</span>
            </button>
          )}
          <button type="button" onClick={playChime} className="btn btn-secondary btn-sm">
            <Volume2 size={14} />
            <span>Test Audio Chime</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="kpi-grid">
        <MetricCard
          title="Total Logged"
          value={alerts.length}
          subtitle={`${unackAlerts.length} awaiting review`}
          icon={<Bell size={20} />}
          accentColor="var(--accent-sky)"
        />
        <MetricCard
          title="Critical Incidents"
          value={criticalCount}
          subtitle={criticalCount > 0 ? 'Immediate operator action' : 'No critical triggers'}
          icon={<AlertOctagon size={20} />}
          accentColor={criticalCount > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)'}
        />
        <MetricCard
          title="Operational Warnings"
          value={warningCount}
          subtitle="Obstacles & contention notices"
          icon={<AlertTriangle size={20} />}
          accentColor="var(--accent-amber)"
        />
        <MetricCard
          title="Advisory Events"
          value={infoCount}
          subtitle="Informational telemetry"
          icon={<Info size={20} />}
          accentColor="var(--accent-violet)"
        />
      </div>

      {/* Severity Filter Tabs */}
      <div
        className="glass-panel"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div className="pill-tabs">
          {[
            { id: 'all', label: `All (${alerts.length})` },
            { id: 'critical', label: `Critical (${criticalCount})` },
            { id: 'warning', label: `Warnings (${warningCount})` },
            { id: 'info', label: `Advisory (${infoCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFilterChange(tab.id)}
              className={`pill-tab ${severityFilter === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          Showing {filteredAlerts.length > 0 ? (safeCurrentPage - 1) * pageSize + 1 : 0}–{Math.min(safeCurrentPage * pageSize, filteredAlerts.length)} of {filteredAlerts.length} entries
        </span>
      </div>

      {/* Alerts List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredAlerts.length === 0 ? (
          <div className="glass-panel empty-state" style={{ padding: '56px 24px' }}>
            <div
              className="empty-state-icon"
              style={{
                width: '58px',
                height: '58px',
                background: 'rgba(16, 185, 129, 0.12)',
                borderColor: 'rgba(16, 185, 129, 0.3)',
                color: 'var(--accent-emerald)',
              }}
            >
              <ShieldCheck size={28} />
            </div>
            <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {alerts.length === 0
                ? isBackendConnected
                  ? 'All Systems Nominal'
                  : 'Không có cảnh báo (Backend Offline - Trống)'
                : 'Không có cảnh báo phù hợp bộ lọc'}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', maxWidth: '400px' }}>
              {alerts.length === 0
                ? isBackendConnected
                  ? 'No unresolved safety incidents or matching alerts recorded in this filter view.'
                  : 'Backend Open-RMF đang tắt hoặc chưa kết nối. Dữ liệu sự cố sẽ hiển thị tại đây khi BE hoạt động.'
                : 'Thử chuyển sang bộ lọc "All" để xem tất cả cảnh báo.'}
            </p>
          </div>
        ) : (
          paginatedAlerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            const isWarning = alert.severity === 'warning';
            const accent = isCritical ? '#EF4444' : isWarning ? '#F59E0B' : 'var(--accent-sky)';

            return (
              <div
                key={alert.id}
                className="glass-panel"
                style={{
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                  borderLeft: `4px solid ${accent}`,
                  background: isCritical
                    ? 'rgba(239, 68, 68, 0.05)'
                    : isWarning
                    ? 'rgba(245, 158, 11, 0.04)'
                    : 'var(--bg-glass)',
                  opacity: alert.acknowledged ? 0.8 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: '1 1 320px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '8px',
                      background: isCritical
                        ? 'rgba(239, 68, 68, 0.15)'
                        : isWarning
                        ? 'rgba(245, 158, 11, 0.15)'
                        : 'var(--bg-surface-elevated)',
                      border: `1px solid ${
                        isCritical
                          ? 'rgba(239, 68, 68, 0.3)'
                          : isWarning
                          ? 'rgba(245, 158, 11, 0.3)'
                          : 'var(--border-subtle)'
                      }`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: accent,
                      flexShrink: 0,
                    }}
                  >
                    {isCritical ? (
                      <AlertOctagon size={20} />
                    ) : isWarning ? (
                      <AlertTriangle size={20} />
                    ) : (
                      <Info size={20} />
                    )}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {alert.title}
                      </h4>
                      <span
                        className={`status-badge ${
                          isCritical
                            ? 'status-emergency'
                            : isWarning
                            ? 'status-charging'
                            : 'status-moving'
                        }`}
                      >
                        {alert.severity}
                      </span>
                      {alert.acknowledged && (
                        <span className="status-badge status-completed">
                          Acknowledged
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '5px', lineHeight: 1.5 }}>
                      {alert.message}
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                        marginTop: '8px',
                        fontSize: '12px',
                        color: 'var(--text-muted)',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                      {alert.entity_type && (
                        <span
                          style={{
                            padding: '2px 7px',
                            borderRadius: '5px',
                            background: 'var(--bg-surface-elevated)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {alert.entity_type.toUpperCase()}: {alert.entity_id || 'System'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  {!alert.acknowledged && (
                    <button
                      type="button"
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="btn btn-secondary btn-sm"
                    >
                      <Check size={14} />
                      <span>Acknowledge</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => dismissAlert(alert.id)}
                    className="btn btn-secondary btn-sm"
                    title="Dismiss alert"
                    aria-label="Dismiss alert"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}

        {/* Pagination controls if more than 1 page */}
        {totalPages > 1 && (
          <div className="glass-panel" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Page {safeCurrentPage} of {totalPages}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="pagination-btn"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  type="button"
                  key={p}
                  className={`pagination-btn ${safeCurrentPage === p ? 'active' : ''}`}
                  onClick={() => setCurrentPage(p)}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                className="pagination-btn"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
