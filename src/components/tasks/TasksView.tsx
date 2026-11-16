import { useState, useMemo, type FC } from 'react';
import {
  ListTodo,
  Plus,
  Search,
  Layers,
  Clock,
  CheckCircle2,
  Ban,
  Activity,
  Eye,
  ArrowUpDown,
  ArrowDown,
  ArrowUp,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { useFms } from '../../context/FmsContext';
import { TaskDispatcherModal } from './TaskDispatcherModal';
import { TaskInspectorModal } from './TaskInspectorModal';

export const TasksView: FC = () => {
  const { tasks, selectedTaskId, setSelectedTaskId, cancelTask, isBackendConnected } = useFms();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isDispatcherOpen, setIsDispatcherOpen] = useState(false);
  const [sortField, setSortField] = useState<'created' | 'id' | 'status' | 'progress'>('created');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.booking.id.toLowerCase().includes(search.toLowerCase()) ||
        (task.booking.requester || '').toLowerCase().includes(search.toLowerCase()) ||
        (task.assigned_to?.name || '').toLowerCase().includes(search.toLowerCase());

      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || task.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [tasks, search, statusFilter, categoryFilter]);

  const sortedTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) => {
      let result = 0;
      if (sortField === 'created') {
        const timeA = a.booking.unix_millis_request_time || a.unix_millis_start_time || 0;
        const timeB = b.booking.unix_millis_request_time || b.unix_millis_start_time || 0;
        result = timeA - timeB;
      } else if (sortField === 'id') {
        result = a.booking.id.localeCompare(b.booking.id);
      } else if (sortField === 'status') {
        result = (a.status || '').localeCompare(b.status || '');
      } else if (sortField === 'progress') {
        result = (a.progress || 0) - (b.progress || 0);
      }

      return sortOrder === 'desc' ? -result : result;
    });
  }, [filteredTasks, sortField, sortOrder]);

  // Pagination Calculations
  const totalTasks = sortedTasks.length;
  const totalPages = Math.max(1, Math.ceil(totalTasks / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedTasks = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * pageSize;
    return sortedTasks.slice(startIdx, startIdx + pageSize);
  }, [sortedTasks, safeCurrentPage, pageSize]);

  const startIndex = totalTasks > 0 ? (safeCurrentPage - 1) * pageSize + 1 : 0;
  const endIndex = Math.min(safeCurrentPage * pageSize, totalTasks);

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | string)[] = [];
    if (safeCurrentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, '...', totalPages);
    } else if (safeCurrentPage >= totalPages - 3) {
      pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, '...', totalPages);
    }
    return pages;
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: string) => {
    setCategoryFilter(val);
    setCurrentPage(1);
  };

  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (val: number) => {
    setPageSize(val);
    setCurrentPage(1);
  };

  const handleSort = (field: 'created' | 'id' | 'status' | 'progress') => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const underwayCount = tasks.filter((t) => t.status === 'underway').length;
  const queuedCount = tasks.filter((t) => t.status === 'queued' || t.status === 'pending').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;

  return (
    <div className="page-stack">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-eyebrow">
            <ListTodo size={11} />
            <span>Task Dispatch & Lifecycle</span>
          </div>
          <h1 className="page-title">Mission & Task Orchestrator</h1>
          <p className="page-subtitle">
            Real-time Open-RMF task bidding, phase execution tracking & live ROS2 logs
          </p>
        </div>

        <button type="button" onClick={() => setIsDispatcherOpen(true)} className="btn btn-primary">
          <Plus size={16} />
          <span>Dispatch New Mission</span>
        </button>
      </div>

      {/* Mission Summary Strip */}
      <div className="kpi-grid">
        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Underway
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, fontFamily: 'var(--font-sans)', color: 'var(--accent-sky)', marginTop: '4px' }}>
              {underwayCount}
            </div>
          </div>
          <div className="section-icon">
            <Activity size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Queued Pool
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, fontFamily: 'var(--font-display)', color: '#C4B5FD', marginTop: '4px' }}>
              {queuedCount}
            </div>
          </div>
          <div className="section-icon" style={{ color: 'var(--accent-violet)', borderColor: 'rgba(139, 92, 246, 0.3)', background: 'rgba(139, 92, 246, 0.1)' }}>
            <Clock size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Completed
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--accent-emerald)', marginTop: '4px' }}>
              {completedCount}
            </div>
          </div>
          <div className="section-icon" style={{ color: 'var(--accent-emerald)', borderColor: 'rgba(16, 185, 129, 0.3)', background: 'rgba(16, 185, 129, 0.1)' }}>
            <CheckCircle2 size={18} />
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Total Logged
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', marginTop: '4px' }}>
              {tasks.length}
            </div>
          </div>
          <div className="section-icon" style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)', background: 'rgba(255, 255, 255, 0.04)' }}>
            <Layers size={18} />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '260px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '380px' }}>
            <Search
              size={15}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="text"
              className="fms-input"
              aria-label="Search tasks"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search Task ID, requester, or robot..."
              style={{ paddingLeft: '36px', paddingRight: search ? '32px' : '12px', fontSize: '12.5px' }}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                title="Clear search"
                onClick={() => handleSearchChange('')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className="fms-select"
            aria-label="Filter by task category"
            value={categoryFilter}
            onChange={(e) => handleCategoryChange(e.target.value)}
            style={{ width: 'auto', minWidth: '155px', fontSize: '12.5px' }}
          >
            <option value="all">All Categories</option>
            <option value="delivery">Delivery</option>
            <option value="patrol">Patrol</option>
            <option value="clean">Clean</option>
            <option value="move">Direct Move</option>
          </select>
        </div>

        {/* Status Pill Tabs */}
        <div className="pill-tabs">
          {[
            { id: 'all', label: `All (${tasks.length})` },
            { id: 'underway', label: `Underway (${underwayCount})` },
            { id: 'queued', label: `Queued (${queuedCount})` },
            { id: 'completed', label: `Done (${completedCount})` },
          ].map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => handleStatusChange(tab.id)}
              className={`pill-tab ${statusFilter === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tasks Table */}
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="fms-table" style={{ minWidth: '800px' }}>
            <thead>
              <tr>
                <th onClick={() => handleSort('id')} style={{ cursor: 'pointer', userSelect: 'none', paddingLeft: '22px' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: sortField === 'id' ? 'var(--accent-sky)' : 'inherit' }}>Task ID</span>
                    {sortField === 'id' ? (
                      sortOrder === 'desc' ? (
                        <ArrowDown size={13} color="var(--accent-sky)" />
                      ) : (
                        <ArrowUp size={13} color="var(--accent-sky)" />
                      )
                    ) : (
                      <ArrowUpDown size={12} color="var(--text-muted)" />
                    )}
                  </div>
                </th>
                <th>Category</th>
                <th onClick={() => handleSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: sortField === 'status' ? 'var(--accent-sky)' : 'inherit' }}>Status</span>
                    {sortField === 'status' ? (
                      sortOrder === 'desc' ? (
                        <ArrowDown size={13} color="var(--accent-sky)" />
                      ) : (
                        <ArrowUp size={13} color="var(--accent-sky)" />
                      )
                    ) : (
                      <ArrowUpDown size={12} color="var(--text-muted)" />
                    )}
                  </div>
                </th>
                <th>Assigned Robot</th>
                <th onClick={() => handleSort('progress')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: sortField === 'progress' ? 'var(--accent-sky)' : 'inherit' }}>Progress</span>
                    {sortField === 'progress' ? (
                      sortOrder === 'desc' ? (
                        <ArrowDown size={13} color="var(--accent-sky)" />
                      ) : (
                        <ArrowUp size={13} color="var(--accent-sky)" />
                      )
                    ) : (
                      <ArrowUpDown size={12} color="var(--text-muted)" />
                    )}
                  </div>
                </th>
                <th>Requester</th>
                <th onClick={() => handleSort('created')} style={{ cursor: 'pointer', userSelect: 'none' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: sortField === 'created' ? 'var(--accent-sky)' : 'inherit' }}>Created</span>
                    {sortField === 'created' ? (
                      sortOrder === 'desc' ? (
                        <ArrowDown size={13} color="var(--accent-sky)" />
                      ) : (
                        <ArrowUp size={13} color="var(--accent-sky)" />
                      )
                    ) : (
                      <ArrowUpDown size={12} color="var(--text-muted)" />
                    )}
                  </div>
                </th>
                <th style={{ textAlign: 'right', paddingRight: '22px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedTasks.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                      {tasks.length === 0
                        ? isBackendConnected
                          ? 'Chưa có nhiệm vụ nào'
                          : 'Chưa có nhiệm vụ (Backend Offline - Trống)'
                        : 'Không tìm thấy nhiệm vụ phù hợp'}
                    </div>
                    <div style={{ fontSize: '12.5px' }}>
                      {tasks.length === 0
                        ? isBackendConnected
                          ? 'Hệ thống chưa có nhiệm vụ nào đang xếp hàng hoặc thực thi. Bấm Dispatch New Mission để tạo nhiệm vụ.'
                          : 'Backend Open-RMF đang tắt hoặc chưa kết nối. Dữ liệu nhiệm vụ sẽ hiển thị tại đây khi BE hoạt động.'
                        : 'Thử điều chỉnh bộ lọc tìm kiếm hoặc thể loại nhiệm vụ.'}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedTasks.map((task) => {
                  const isUnderway = task.status === 'underway';
                  const progressVal = task.progress || 0;
                  return (
                    <tr
                      key={task.booking.id}
                      onClick={() => setSelectedTaskId(task.booking.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td style={{ paddingLeft: '22px' }}>
                        <span className="mono-telemetry" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {task.booking.id}
                        </span>
                      </td>

                      <td>
                        <span className={`cat-badge cat-${task.category}`}>{task.category}</span>
                      </td>

                      <td>
                        <span className={`status-badge status-${task.status}`}>{task.status}</span>
                      </td>

                      <td>
                        {task.assigned_to ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 600, color: 'var(--accent-sky)' }}>
                              {task.assigned_to.name}
                            </span>
                            {task.assigned_to.group && (
                              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                ({task.assigned_to.group})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontSize: '12.5px' }}>
                            Unassigned (Pool)
                          </span>
                        )}
                      </td>

                      <td style={{ minWidth: '140px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="progress-track" style={{ flex: 1 }}>
                            <div
                              className="progress-fill"
                              style={{
                                width: `${progressVal}%`,
                                background:
                                  task.status === 'completed'
                                    ? '#10B981'
                                    : task.status === 'failed'
                                    ? '#EF4444'
                                    : 'var(--accent-primary)',
                              }}
                            />
                          </div>
                          <span
                            className="tabular-nums"
                            style={{
                              fontSize: '12.5px',
                              fontFamily: 'var(--font-mono)',
                              color: 'var(--text-secondary)',
                              width: '36px',
                              textAlign: 'right',
                              fontWeight: 600,
                            }}
                          >
                            {progressVal}%
                          </span>
                        </div>
                      </td>

                      <td style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                        {task.booking.requester || 'System'}
                      </td>

                      <td style={{ color: 'var(--text-muted)', fontSize: '12.5px', fontFamily: 'var(--font-mono)' }}>
                        {task.booking.unix_millis_request_time
                          ? new Date(task.booking.unix_millis_request_time).toLocaleTimeString()
                          : task.unix_millis_start_time
                          ? new Date(task.unix_millis_start_time).toLocaleTimeString()
                          : '--'}
                      </td>

                      <td style={{ textAlign: 'right', paddingRight: '22px' }}>
                        <div
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedTaskId(task.booking.id)}
                            className="btn btn-secondary btn-sm"
                            title="Inspect phases and live logs"
                          >
                            <Eye size={13} />
                            <span>Inspect</span>
                          </button>

                          {isUnderway && (
                            <button
                              type="button"
                              onClick={() => cancelTask(task.booking.id)}
                              className="btn btn-danger btn-sm"
                              title="Abort task"
                            >
                              <Ban size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Professional Pagination Footer */}
        {totalTasks > 0 && (
          <div className="pagination-container">
            <div className="pagination-info" style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'nowrap', whiteSpace: 'nowrap', flexShrink: 0 }}>
              <span style={{ whiteSpace: 'nowrap' }}>
                Showing <strong style={{ color: 'var(--text-primary)' }}>{startIndex}</strong>–<strong style={{ color: 'var(--text-primary)' }}>{endIndex}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{totalTasks}</strong> missions
              </span>

              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0, whiteSpace: 'nowrap' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>Per page:</span>
                <select
                  aria-label="Rows per page"
                  className="fms-select"
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  style={{ padding: '3px 8px', fontSize: '12.5px', minWidth: '68px', height: '30px', whiteSpace: 'nowrap' }}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>

            <div className="pagination-controls" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, whiteSpace: 'nowrap' }}>
              <button
                type="button"
                className="pagination-btn"
                onClick={() => setCurrentPage(1)}
                disabled={safeCurrentPage === 1}
                title="First Page"
                aria-label="First page"
              >
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                className="pagination-btn"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                title="Previous Page"
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>

              {getPageNumbers().map((p, idx) =>
                p === '...' ? (
                  <span key={`ellipsis-${idx}`} style={{ padding: '0 4px', color: 'var(--text-muted)', fontSize: '12px' }}>
                    ...
                  </span>
                ) : (
                  <button
                    type="button"
                    key={`page-${p}`}
                    className={`pagination-btn ${safeCurrentPage === p ? 'active' : ''}`}
                    onClick={() => setCurrentPage(p as number)}
                    aria-label={`Page ${p}`}
                  >
                    {p}
                  </button>
                )
              )}

              <button
                type="button"
                className="pagination-btn"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                title="Next Page"
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                className="pagination-btn"
                onClick={() => setCurrentPage(totalPages)}
                disabled={safeCurrentPage === totalPages}
                title="Last Page"
                aria-label="Last page"
              >
                <ChevronsRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Task Dispatcher Modal */}
      <TaskDispatcherModal
        isOpen={isDispatcherOpen}
        onClose={() => setIsDispatcherOpen(false)}
      />

      {/* Task Inspector Modal */}
      <TaskInspectorModal
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
      />
    </div>
  );
};
