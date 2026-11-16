import { useEffect, useState, type FC, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Map,
  Route,
  Bot,
  ListTodo,
  Building2,
  AlertTriangle,
  Sliders,
  Wand2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Radio,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { NavigationTab } from '../../types/fms';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

interface NavItemConfig {
  id: NavigationTab;
  label: string;
  icon: ReactNode;
  badge?: number;
  badgeVariant?: 'cyan' | 'danger' | 'amber';
}

export const Sidebar: FC<SidebarProps> = ({ collapsed, onToggleCollapse }) => {
  const { activeTab, setActiveTab, alerts, tasks, fleets, settings, isBackendConnected } = useFms();
  const [isMobile, setIsMobile] = useState<boolean>(() => window.innerWidth <= 768);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const underwayCount = tasks.filter((t) => t.status === 'underway').length;
  const unackAlertCount = alerts.filter((a) => !a.acknowledged).length;
  const totalRobots = fleets.reduce((acc, f) => acc + f.robots.length, 0);

  const navGroups: { title: string; items: NavItemConfig[] }[] = [
    {
      title: 'Operations',
      items: [
        {
          id: 'overview',
          label: 'Cockpit Overview',
          icon: <LayoutDashboard size={18} />,
        },
        {
          id: 'map',
          label: 'Digital Twin Map',
          icon: <Map size={18} />,
        },
        {
          id: 'tasks',
          label: 'Task Center',
          icon: <ListTodo size={18} />,
          badge: underwayCount,
          badgeVariant: 'cyan',
        },
      ],
    },
    {
      title: 'Fleet & Facility',
      items: [
        {
          id: 'fleets',
          label: 'Fleets & Telemetry',
          icon: <Bot size={18} />,
          badge: totalRobots,
          badgeVariant: 'cyan',
        },
        {
          id: 'infrastructure',
          label: 'Doors & Elevators',
          icon: <Building2 size={18} />,
        },
        {
          id: 'alerts',
          label: 'Alerts & Incidents',
          icon: <AlertTriangle size={18} />,
          badge: unackAlertCount,
          badgeVariant: 'danger',
        },
      ],
    },
    {
      title: 'Engineering',
      items: [
        {
          id: 'traffic-editor',
          label: 'Traffic Editor',
          icon: <Route size={18} />,
        },
        {
          id: 'setup',
          label: 'Setup Wizard',
          icon: <Wand2 size={18} />,
        },
        {
          id: 'settings',
          label: 'System Config',
          icon: <Sliders size={18} />,
        },
      ],
    },
  ];

  const handleNavigate = (tab: NavigationTab) => {
    setActiveTab(tab);
    if (isMobile && !collapsed) {
      onToggleCollapse();
    }
  };

  // On mobile, collapsed === true hides the drawer completely
  if (isMobile && collapsed) {
    return null;
  }

  return (
    <>
      {isMobile && !collapsed && (
        <div
          onClick={onToggleCollapse}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 7, 14, 0.72)',
            WebkitBackdropFilter: 'blur(4px)',
            backdropFilter: 'blur(4px)',
            zIndex: 55,
          }}
        />
      )}

      <aside
        style={{
          width: collapsed ? '72px' : '248px',
          flexShrink: 0,
          background: 'var(--bg-card)',
          borderRight: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          zIndex: isMobile ? 60 : 40,
          position: isMobile ? 'fixed' : 'relative',
          top: 0,
          bottom: 0,
          left: 0,
          boxShadow: isMobile ? '0 10px 30px rgba(0, 0, 0, 0.5)' : 'none',
        }}
      >
        {/* Brand Block */}
        <div
          style={{
            height: '56px',
            padding: collapsed ? '0 14px' : '0 16px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            gap: '10px',
            flexShrink: 0,
          }}
        >
          <div
            onClick={() => handleNavigate('overview')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '6px',
                background: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Cpu size={17} color="var(--accent-sky)" />
            </div>

            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: '14px',
                      fontWeight: 700,
                      letterSpacing: '0.02em',
                      color: 'var(--text-primary)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    VNTT <span style={{ color: 'var(--accent-sky)' }}>FMS</span>
                  </span>
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 600,
                      fontFamily: 'var(--font-mono)',
                      padding: '1.5px 6px',
                      borderRadius: '4px',
                      background: 'var(--bg-surface-elevated)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    v2.0
                  </span>
                </div>
                <div
                  style={{
                    fontSize: '11.5px',
                    color: 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  Open-RMF Command
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Groups */}
        <nav
          style={{
            flex: 1,
            padding: collapsed ? '12px 8px' : '14px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            overflowY: 'auto',
          }}
        >
          {navGroups.map((group) => (
            <div key={group.title} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {!collapsed ? (
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                    padding: '0 8px 4px',
                  }}
                >
                  {group.title}
                </div>
              ) : (
                <div
                  style={{
                    height: '1px',
                    background: 'var(--border-subtle)',
                    margin: '2px 6px 3px',
                  }}
                />
              )}

              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                const isDangerBadge = item.badgeVariant === 'danger';
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed ? item.label : undefined}
                    onClick={() => handleNavigate(item.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: collapsed ? '9px 0' : '7.5px 10px',
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      borderRadius: '6px',
                      background: isActive
                        ? 'var(--bg-surface-elevated)'
                        : 'transparent',
                      border: isActive
                        ? '1px solid var(--border-medium)'
                        : '1px solid transparent',
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                      outline: 'none',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'var(--bg-card-hover)';
                        e.currentTarget.style.color = 'var(--text-primary)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--text-secondary)';
                      }
                    }}
                  >
                    {isActive && (
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: '18%',
                          bottom: '18%',
                          width: '3px',
                          borderRadius: '0 2px 2px 0',
                          background: 'var(--accent-primary)',
                        }}
                      />
                    )}

                    <div
                      style={{
                        flexShrink: 0,
                        color: isActive ? 'var(--accent-sky)' : 'inherit',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {item.icon}
                    </div>

                    {!collapsed && (
                      <span
                        style={{
                          fontSize: '13.5px',
                          fontWeight: isActive ? 600 : 500,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.label}
                      </span>
                    )}

                    {!collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span
                        style={{
                          marginLeft: 'auto',
                          padding: '1.5px 7px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: 700,
                          fontFamily: 'var(--font-mono)',
                          background: isDangerBadge
                            ? 'rgba(239, 68, 68, 0.16)'
                            : 'var(--bg-surface-elevated)',
                          color: isDangerBadge ? '#FCA5A5' : 'var(--text-secondary)',
                          border: `1px solid ${
                            isDangerBadge ? 'rgba(239, 68, 68, 0.35)' : 'var(--border-subtle)'
                          }`,
                        }}
                      >
                        {item.badge}
                      </span>
                    )}

                    {collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '6px',
                          right: '8px',
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          background: isDangerBadge ? '#EF4444' : 'var(--accent-sky)',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Runtime Card + Collapse Toggle */}
        <div
          style={{
            padding: collapsed ? '10px 8px' : '10px 12px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            gap: '8px',
            background: 'var(--bg-card)',
          }}
        >
          {!collapsed && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                minWidth: 0,
              }}
            >
              <Radio
                size={13}
                color={
                  settings.simulationMode
                    ? 'var(--accent-amber)'
                    : isBackendConnected
                    ? 'var(--accent-emerald)'
                    : 'var(--accent-crimson)'
                }
              />
              <span
                style={{
                  fontSize: '11.5px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {settings.simulationMode
                  ? 'SIM ENGINE'
                  : isBackendConnected
                  ? 'RMF SYNCED'
                  : 'DISCONNECTED'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            className="btn btn-secondary btn-sm"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{ width: '30px', height: '28px', padding: 0, flexShrink: 0 }}
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>
      </aside>
    </>
  );
};
