import { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { fetchComplaints, fetchPublicComplaints, voteComplaint } from '../../redux/slices/complaintSlice';
import { CitizenLayout } from '../../layouts/AppLayout';
import { StatusBadge, PriorityBadge } from '../../components/shared/Badges';
import MapView from '../../components/shared/MapView';
import {
  AlertCircle, ArrowRight, CheckCircle2, Clock, FileText, PlusCircle,
  ThumbsUp, TrendingUp, Globe, User, Search, ArrowUpDown, Calendar, MapPin, Flame, Info
} from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { COMPLAINT_CATEGORIES, STATUS_CONFIG } from '../../utils/constants';
import { CardSkeleton, StatCardSkeleton } from '../../components/shared/Skeletons';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const TABS = [
  { id: 'mine', label: 'My Complaints', icon: <User size={14} /> },
  { id: 'public', label: 'Public Feed', icon: <Globe size={14} /> },
  { id: 'trending', label: 'Trending', icon: <Flame size={14} /> },
];

const PUBLIC_SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Latest', icon: '🕐' },
  { value: 'createdAt:asc', label: 'Oldest', icon: '📅' },
  { value: 'supportCount:desc', label: 'Most Supported', icon: '🔥' },
];

// Compact complaint card for public feed / trending
const PublicComplaintCard = ({ complaint, userId, onVote, onNavigate }) => {
  const hasVoted = complaint.votes?.some(v =>
    (typeof v === 'string' ? v : v?._id?.toString?.() || v?.toString?.()) === userId?.toString()
  );
  const CategoryIcon = COMPLAINT_CATEGORIES[complaint.category]?.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-hover p-4 cursor-pointer"
      onClick={() => onNavigate(`/complaints/${complaint._id}`)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-semibold text-slate-400">{complaint.complaintId}</span>
            <StatusBadge status={complaint.status} />
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              {CategoryIcon && <CategoryIcon size={11} />} {complaint.category}
            </span>
          </div>
          <h4 className="font-bold text-slate-800 dark:text-white text-sm line-clamp-1">{complaint.title}</h4>
          <div className="flex items-center gap-3 text-[10px] text-slate-400 flex-wrap">
            <span className="flex items-center gap-0.5">
              <MapPin size={9} /> {complaint.location?.area}, {complaint.location?.city}
            </span>
            <span className="flex items-center gap-0.5">
              <Calendar size={9} /> {new Date(complaint.createdAt).toLocaleDateString('en-IN')}
            </span>
            <span className="text-slate-400">by {complaint.citizen?.name}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onVote(complaint._id); }}
            className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-xs transition-all border-2 ${
              hasVoted
                ? 'bg-primary-500 text-white border-primary-500'
                : 'bg-slate-50 dark:bg-gray-800 text-slate-500 border-slate-200 dark:border-gray-700 hover:border-primary-400 hover:text-primary-600'
            }`}
          >
            <ThumbsUp size={14} className={hasVoted ? 'fill-white' : ''} />
            <span>{complaint.supportCount || 0}</span>
          </button>
          
          <button
            onClick={(e) => { e.stopPropagation(); onNavigate(`/gis-map?zoomTo=${complaint._id}`); }}
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-xs bg-slate-100 dark:bg-gray-800 text-slate-500 border border-slate-200 dark:border-gray-700 hover:bg-slate-200 dark:hover:bg-gray-700 transition-colors"
          >
            <MapPin size={14} /> Map
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default function CitizenDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { complaints, loading, publicComplaints, publicLoading, publicTotal } = useSelector((s) => s.complaints);

  const [activeTab, setActiveTab] = useState('mine');
  const [publicSort, setPublicSort] = useState('createdAt:desc');
  const [publicSearch, setPublicSearch] = useState('');
  const [publicCategory, setPublicCategory] = useState('');
  const [publicPage, setPublicPage] = useState(1);

  useEffect(() => {
    dispatch(fetchComplaints({ limit: 5 }));
  }, [dispatch]);

  const [pubSortBy, pubOrder] = publicSort.split(':');

  const loadPublic = useCallback(() => {
    dispatch(fetchPublicComplaints({
      sortBy: pubSortBy,
      order: pubOrder,
      search: publicSearch,
      category: publicCategory,
      page: publicPage,
      limit: 10,
    }));
  }, [dispatch, pubSortBy, pubOrder, publicSearch, publicCategory, publicPage]);

  useEffect(() => {
    if (activeTab === 'public' || activeTab === 'trending') {
      loadPublic();
    }
  }, [activeTab, publicSort, publicCategory, publicPage]);

  const handlePublicSearch = (e) => {
    e.preventDefault();
    setPublicPage(1);
    loadPublic();
  };

  const handleVote = async (complaintId) => {
    try {
      const result = await dispatch(voteComplaint(complaintId));
      if (voteComplaint.fulfilled.match(result)) {
        const { hasVoted } = result.payload;
        toast.success(hasVoted ? 'Support added!' : 'Support removed');
        // Refresh public feed
        if (activeTab === 'public' || activeTab === 'trending') loadPublic();
      } else {
        toast.error(result.payload || 'Failed to vote');
      }
    } catch {
      toast.error('Failed to vote');
    }
  };

  // Calculate statistics
  const total = complaints.length;
  const resolved = complaints.filter((c) => ['resolved', 'verified'].includes(c.status)).length;
  const pending = complaints.filter((c) => ['pending', 'assigned_dept', 'assigned_officer', 'inspection', 'wip', 'escalated'].includes(c.status)).length;
  const supported = complaints.filter((c) => c.votes?.some(v =>
    (typeof v === 'string' ? v : v?._id?.toString?.() || v?.toString?.()) === user?._id?.toString()
  )).length;

  const stats = [
    { label: 'My Complaints', value: total, icon: <FileText size={20} />, color: 'bg-blue-500/10 text-blue-500' },
    { label: 'Pending', value: pending, icon: <Clock size={20} />, color: 'bg-amber-500/10 text-amber-500' },
    { label: 'Resolved', value: resolved, icon: <CheckCircle2 size={20} />, color: 'bg-emerald-500/10 text-emerald-500' },
    { label: 'Supported', value: supported, icon: <ThumbsUp size={20} />, color: 'bg-primary-500/10 text-primary-500' },
  ];

  const chartData = {
    labels: ['Pending', 'Resolved', 'Active WIP', 'Escalated'],
    datasets: [{
      data: [
        complaints.filter(c => ['pending', 'assigned_dept', 'assigned_officer'].includes(c.status)).length,
        complaints.filter(c => ['resolved', 'verified'].includes(c.status)).length,
        complaints.filter(c => ['inspection', 'wip'].includes(c.status)).length,
        complaints.filter(c => c.status === 'escalated').length
      ],
      backgroundColor: ['#f59e0b', '#10b981', '#3b82f6', '#ef4444'],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  const chartOptions = {
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 6, font: { size: 10 } } }
    },
    cutout: '70%',
    maintainAspectRatio: false
  };

  // Trending complaints — top 5 by supportCount from public feed
  const trendingComplaints = [...publicComplaints]
    .sort((a, b) => (b.supportCount || 0) - (a.supportCount || 0))
    .slice(0, 10);

  return (
    <CitizenLayout title="Citizen Dashboard">
      <div className="space-y-6">
        {/* Welcome Section — premium gradient with pattern overlay */}
        <div className="relative overflow-hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 bg-gradient-to-r from-primary-600 via-primary-500 to-civic-500 rounded-3xl text-white shadow-glow">
          {/* Subtle mesh background */}
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='1'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E\")" }} />
          <div className="relative">
            <h2 className="text-2xl font-display font-bold">Welcome back, {user?.name}!</h2>
            <p className="text-primary-100 text-sm mt-1">
              Make your city better. Report issues and track them to resolution.
            </p>
          </div>
          <Link
            to="/citizen/complaints/new"
            className="relative btn bg-white text-primary-700 hover:bg-slate-50 btn-md shadow-lg font-semibold shrink-0 transition-all hover:scale-105"
          >
            <PlusCircle size={18} /> Report New Issue
          </Link>
        </div>

        {/* Stats Grid — glassmorphism cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {loading ? (
            [...Array(4)].map((_, i) => <StatCardSkeleton key={i} />)
          ) : (
            stats.map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="relative overflow-hidden card p-5 hover:shadow-lg transition-shadow"
              >
                {/* Glow orb */}
                <div className={`absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-10 blur-2xl ${s.color.split(' ')[0]}`} />
                <div className="relative">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${s.color}`}>
                    {s.icon}
                  </div>
                  <p className="text-3xl font-display font-bold text-slate-800 dark:text-white">{s.value}</p>
                  <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-0.5">{s.label}</p>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-gray-800/60 rounded-2xl w-fit">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-gray-900 text-slate-800 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* ─── MY COMPLAINTS TAB ────────────────────────────────────────────────── */}
        {activeTab === 'mine' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">
                  Recent Submissions
                </h3>
                <Link to="/citizen/complaints" className="text-primary-600 hover:text-primary-700 text-sm font-semibold flex items-center gap-1">
                  View All <ArrowRight size={14} />
                </Link>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => <CardSkeleton key={n} />)}
                </div>
              ) : complaints.length === 0 ? (
                <div className="card p-8 text-center text-slate-500">
                  <AlertCircle className="mx-auto mb-3 text-slate-400" size={32} />
                  <p className="font-semibold">No complaints reported yet</p>
                  <p className="text-sm mt-1">Notice a civic issue? Let authorities know.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {complaints.map((c) => (
                    <motion.div
                      key={c._id}
                      onClick={() => navigate(`/complaints/${c._id}`)}
                      className="card-hover p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 cursor-pointer"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-slate-400">{c.complaintId}</span>
                          <StatusBadge status={c.status} />
                          <PriorityBadge priority={c.priority} />
                        </div>
                        <h4 className="font-bold text-slate-800 dark:text-white line-clamp-1">{c.title}</h4>
                        <p className="text-xs text-slate-500">📍 {c.location?.address || `${c.location?.area}, ${c.location?.city}`}</p>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center gap-2 self-end sm:self-center shrink-0">
                        <span className="text-xs text-slate-400">
                          {new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/gis-map?zoomTo=${c._id}`); }}
                          className="p-2 rounded-lg bg-slate-100 dark:bg-gray-800 text-slate-500 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                          title="View on Map"
                        >
                          <MapPin size={14} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Map View */}
            <div className="space-y-4">
              <div className="card p-6 min-h-[300px]">
                <h3 className="font-display font-bold text-slate-800 dark:text-white text-sm mb-4">Status Breakdown</h3>
                {loading ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="w-32 h-32 rounded-full border-4 border-slate-100 dark:border-gray-800 border-t-slate-300 dark:border-t-gray-600 animate-spin" />
                  </div>
                ) : complaints.length > 0 ? (
                  <div className="h-48 relative">
                    <Doughnut data={chartData} options={chartOptions} />
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-slate-400 text-xs text-center px-4">
                    Report an issue to see your breakdown chart.
                  </div>
                )}
              </div>
              <h3 className="font-display font-bold text-slate-800 dark:text-white">Locality Map</h3>
              <div className="card overflow-hidden"><MapView height="320px" complaints={complaints} interactive={true} /></div>
              <div className="p-4 bg-primary-50 dark:bg-primary-900/10 rounded-2xl border border-primary-100 dark:border-primary-900/20 text-xs">
                <p className="font-semibold text-primary-700 dark:text-primary-400 flex items-center gap-1.5 mb-0.5">
                  <Info size={12} /> Map Tip
                </p>
                <p className="text-slate-500 dark:text-slate-400">Pins indicate issues you reported. Color shows priority level (Red=Critical, Orange=High).</p>
              </div>
            </div>
          </div>
        )}

        {/* ─── PUBLIC FEED TAB ──────────────────────────────────────────────────── */}
        {activeTab === 'public' && (
          <div className="space-y-4">
            {/* Public Feed Filter bar */}
            <div className="card p-4">
              <form onSubmit={handlePublicSearch} className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1">
                  <label className="text-xs font-semibold text-slate-500">Search</label>
                  <div className="relative mt-1">
                    <input
                      type="text"
                      placeholder="Search public complaints..."
                      value={publicSearch}
                      onChange={(e) => setPublicSearch(e.target.value)}
                      className="form-input text-xs pl-8"
                    />
                    <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500">Category</label>
                  <select
                    value={publicCategory}
                    onChange={(e) => { setPublicCategory(e.target.value); setPublicPage(1); }}
                    className="form-select text-xs mt-1"
                  >
                    <option value="">All Categories</option>
                    {Object.entries(COMPLAINT_CATEGORIES).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <ArrowUpDown size={10} /> Sort
                  </label>
                  <select
                    value={publicSort}
                    onChange={(e) => { setPublicSort(e.target.value); setPublicPage(1); }}
                    className="form-select text-xs mt-1"
                  >
                    {PUBLIC_SORT_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn-primary btn-sm">Search</button>
              </form>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                <Globe size={12} className="inline mr-1" />
                {publicTotal} public complaints in your city
              </span>
            </div>

            {publicLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => <CardSkeleton key={n} />)}
              </div>
            ) : publicComplaints.length === 0 ? (
              <div className="card p-12 text-center">
                <Globe className="mx-auto mb-3 text-slate-300" size={36} />
                <p className="font-semibold text-slate-700 dark:text-slate-300">No public complaints found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {publicComplaints.map(c => (
                  <PublicComplaintCard
                    key={c._id}
                    complaint={c}
                    userId={user?._id}
                    onVote={handleVote}
                    onNavigate={navigate}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TRENDING TAB ─────────────────────────────────────────────────────── */}
        {activeTab === 'trending' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-primary-600" size={20} />
              <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">Trending Complaints</h3>
              <span className="text-xs text-slate-400 font-medium">— sorted by community support</span>
            </div>

            {publicLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(n => <div key={n} className="skeleton h-20 w-full" />)}
              </div>
            ) : trendingComplaints.length === 0 ? (
              <div className="card p-12 text-center">
                <TrendingUp className="mx-auto mb-3 text-slate-300" size={36} />
                <p className="font-semibold text-slate-700 dark:text-slate-300">No trending complaints yet</p>
                <p className="text-xs text-slate-400 mt-1">Support public complaints to help them trend.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {trendingComplaints.map((c, idx) => (
                  <div key={c._id} className="flex items-center gap-3">
                    {/* Rank badge */}
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                      idx === 0 ? 'bg-amber-400 text-white' :
                      idx === 1 ? 'bg-slate-400 text-white' :
                      idx === 2 ? 'bg-amber-700/80 text-white' :
                      'bg-slate-100 dark:bg-gray-800 text-slate-500'
                    }`}>
                      #{idx + 1}
                    </div>
                    <div className="flex-1">
                      <PublicComplaintCard
                        complaint={c}
                        userId={user?._id}
                        onVote={handleVote}
                        onNavigate={navigate}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="card p-4 text-xs bg-primary-50 dark:bg-primary-900/10 border border-primary-100 dark:border-primary-900/20">
              <p className="font-semibold text-primary-700 dark:text-primary-400 mb-1 flex items-center gap-1">
                <TrendingUp size={12} /> Why trending matters
              </p>
              <p className="text-slate-600 dark:text-slate-400">Complaints with more public support get higher priority automatically. Support your neighbours' complaints to solve community issues faster.</p>
            </div>
          </div>
        )}
      </div>
    </CitizenLayout>
  );
}
