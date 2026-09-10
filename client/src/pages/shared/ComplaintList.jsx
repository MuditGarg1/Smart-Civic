import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchComplaints } from '../../redux/slices/complaintSlice';
import { CitizenLayout, RoleLayout } from '../../layouts/AppLayout';
import { StatusBadge, PriorityBadge } from '../../components/shared/Badges';
import { COMPLAINT_CATEGORIES, STATUS_CONFIG, PRIORITY_CONFIG } from '../../utils/constants';
import { Search, Filter, RefreshCw, Eye, Calendar, MapPin, ThumbsUp, ArrowUpDown, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

const LAYOUT_MAP = {
  citizen: 'My Grievances History',
  officer: 'My Assigned Work Orders',
  dept_admin: 'Department Queue',
  super_admin: 'Central Database Search',
};

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Latest First', icon: '🕐' },
  { value: 'createdAt:asc', label: 'Oldest First', icon: '📅' },
  { value: 'supportCount:desc', label: 'Most Supported', icon: '🔥' },
];
const LayoutWrapper = ({ role, title, children }) => {
  if (role === 'citizen') {
    return <CitizenLayout title={title}>{children}</CitizenLayout>;
  }
  return <RoleLayout title={title} role={role}>{children}</RoleLayout>;
};

export default function ComplaintList() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const { complaints, total, pages, page, loading } = useSelector(s => s.complaints);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [currentPage, setCurrentPage] = useState(1);

  const [sortBy, order] = sortOption.split(':');

  const loadComplaints = useCallback(() => {
    dispatch(fetchComplaints({
      search,
      status,
      category,
      priority,
      sortBy,
      order,
      page: currentPage,
      limit: 10,
    }));
  }, [dispatch, search, status, category, priority, sortBy, order, currentPage]);

  useEffect(() => {
    loadComplaints();
  }, [currentPage, status, category, priority, sortOption]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadComplaints();
  };

  const handleReset = () => {
    setSearch('');
    setStatus('');
    setCategory('');
    setPriority('');
    setSortOption('createdAt:desc');
    setCurrentPage(1);
  };

  const layoutTitle = LAYOUT_MAP[user?.role] || 'Complaints Database';

  return (
    <LayoutWrapper role={user?.role} title={layoutTitle}>
      <div className="space-y-6">
        {/* Filters and Search panel */}
        <div className="card p-5">
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            {/* Search Input */}
            <div className="lg:col-span-2">
              <label className="text-xs font-semibold text-slate-500">Search Keywords</label>
              <div className="relative mt-1">
                <input
                  id="list-search"
                  type="text"
                  placeholder="Search by ID, title..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input text-xs pl-9"
                />
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Status Select */}
            <div>
              <label className="text-xs font-semibold text-slate-500">Status</label>
              <select
                id="list-status"
                value={status}
                onChange={(e) => { setStatus(e.target.value); setCurrentPage(1); }}
                className="form-select text-xs mt-1"
              >
                <option value="">All Statuses</option>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            {/* Category Select */}
            <div>
              <label className="text-xs font-semibold text-slate-500">Category</label>
              <select
                id="list-category"
                value={category}
                onChange={(e) => { setCategory(e.target.value); setCurrentPage(1); }}
                className="form-select text-xs mt-1"
              >
                <option value="">All Categories</option>
                {Object.entries(COMPLAINT_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            {/* Sort Select */}
            <div>
              <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <ArrowUpDown size={10} /> Sort By
              </label>
              <select
                id="list-sort"
                value={sortOption}
                onChange={(e) => { setSortOption(e.target.value); setCurrentPage(1); }}
                className="form-select text-xs mt-1"
              >
                {SORT_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.icon} {opt.label}</option>
                ))}
              </select>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 justify-end">
              <button type="submit" className="btn-primary btn-sm flex-1">Search</button>
              <button type="button" onClick={handleReset} className="btn-secondary btn-sm" title="Reset Filters">
                <RefreshCw size={14} />
              </button>
            </div>
          </form>

          {/* Active sort indicator */}
          {sortOption === 'supportCount:desc' && (
            <div className="flex items-center gap-1.5 mt-3 text-xs text-primary-600 dark:text-primary-400 font-medium">
              <TrendingUp size={12} />
              Sorted by most community support — showing most popular complaints first
            </div>
          )}
        </div>

        {/* Results summary */}
        {!loading && (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Showing {complaints.length} of {total} complaints</span>
            <span>{pages > 1 && `Page ${currentPage} of ${pages}`}</span>
          </div>
        )}

        {/* Content list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map(n => <div key={n} className="skeleton h-24 w-full" />)}
          </div>
        ) : complaints.length === 0 ? (
          <div className="card p-12 text-center text-slate-500">
            <Filter className="mx-auto mb-3 text-slate-300" size={36} />
            <p className="font-semibold text-slate-700 dark:text-slate-300">No complaints found</p>
            <p className="text-xs text-slate-400 mt-1">Try resetting the filters or modifying your search query.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {complaints.map((c) => (
              <motion.div
                key={c._id}
                onClick={() => navigate(`/complaints/${c._id}`)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="card-hover p-5 flex flex-col md:flex-row justify-between items-start gap-4 cursor-pointer relative overflow-hidden"
              >
                {c.isEscalated && (
                  <div className="absolute top-0 right-0 bg-red-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-bl-lg uppercase tracking-wider">
                    Escalated
                  </div>
                )}
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-slate-400">{c.complaintId}</span>
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                      {COMPLAINT_CATEGORIES[c.category] && (
                        (() => {
                          const Icon = COMPLAINT_CATEGORIES[c.category].icon;
                          return <Icon size={12} />;
                        })()
                      )}
                      {c.category}
                    </span>
                    {c.department && (
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: `${c.department.colorCode || '#3B82F6'}15`,
                          color: c.department.colorCode || '#3B82F6',
                        }}
                      >
                        {c.department.icon} {c.department.code}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-800 dark:text-white line-clamp-1">{c.title}</h3>
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                    <span className="flex items-center gap-1">
                      <MapPin size={12} /> {c.location?.area}, {c.location?.city}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar size={12} /> {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </span>
                    {(c.supportCount > 0) && (
                      <span className="flex items-center gap-1 text-primary-600 dark:text-primary-400 font-semibold">
                        <ThumbsUp size={12} /> {c.supportCount} support{c.supportCount !== 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                  {(c.supportCount > 0) && (
                    <div className="flex items-center gap-1 px-3 py-1.5 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 rounded-xl text-xs font-bold">
                      👍 {c.supportCount}
                    </div>
                  )}
                  <button className="btn btn-secondary btn-sm flex items-center gap-1.5 hover:bg-primary-50 dark:hover:bg-primary-950/20 hover:text-primary-600">
                    <Eye size={14} /> View
                  </button>
                </div>
              </motion.div>
            ))}

            {/* Pagination Controls */}
            {pages > 1 && (
              <div className="flex justify-between items-center bg-white dark:bg-gray-900 p-4 border border-slate-200 dark:border-gray-800 rounded-2xl">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="btn btn-secondary btn-sm"
                >
                  ← Previous
                </button>
                <span className="text-xs text-slate-500">
                  Page {currentPage} of {pages} ({total} total)
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(pages, p + 1))}
                  disabled={currentPage === pages}
                  className="btn btn-secondary btn-sm"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </LayoutWrapper>
  );
}
