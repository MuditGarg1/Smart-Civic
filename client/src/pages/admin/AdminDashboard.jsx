import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { RoleLayout } from '../../layouts/AppLayout';
import { StatusBadge } from '../../components/shared/Badges';
import api from '../../services/api';
import {
  ShieldAlert, Users, CheckCircle2, AlertTriangle, FileText,
  Building2, UserCog, UserCheck, ThumbsUp, TrendingUp
} from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { StatCardSkeleton, ChartSkeleton } from '../../components/shared/Skeletons';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/system')
      .then(({ data }) => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load system analytics', err);
        toast.error('Failed to load analytics');
        setLoading(false);
      });
  }, []);

  if (loading || !data) {
    return (
      <RoleLayout title="Super Admin Dashboard" role="super_admin">
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => <StatCardSkeleton key={i} />)}
          </div>
          <ChartSkeleton />
        </div>
      </RoleLayout>
    );
  }

  const {
    summary, categoryBreakdown = [], deptPerformance = [],
    mostActiveDept, mostSupported, recentEscalated = [], avgRating
  } = data;

  const primaryCards = [
    { label: 'Total Grievances', value: summary.total, icon: <FileText size={20} />, color: 'bg-blue-500/10 text-blue-500' },
    { label: 'Unresolved Backlog', value: summary.pending, icon: <AlertTriangle size={20} />, color: 'bg-amber-500/10 text-amber-500' },
    { label: 'Resolution Rate', value: `${summary.resolutionRate}%`, icon: <CheckCircle2 size={20} />, color: 'bg-emerald-500/10 text-emerald-500' },
    { label: 'Escalated', value: summary.escalated, icon: <ShieldAlert size={20} />, color: 'bg-red-500/10 text-red-500' },
  ];

  const userCards = [
    { label: 'Departments', value: summary.departments, icon: <Building2 size={18} />, color: 'bg-indigo-500/10 text-indigo-500' },
    { label: 'Dept Heads', value: summary.deptAdmins, icon: <UserCog size={18} />, color: 'bg-purple-500/10 text-purple-500' },
    { label: 'Field Officers', value: summary.officers, icon: <UserCheck size={18} />, color: 'bg-cyan-500/10 text-cyan-500' },
    { label: 'Citizens', value: summary.citizens, icon: <Users size={18} />, color: 'bg-green-500/10 text-green-500' },
  ];

  // Prepare chart data
  const deptChartData = {
    labels: deptPerformance.map(d => d.code),
    datasets: [
      {
        label: 'Resolved',
        data: deptPerformance.map(d => d.resolved),
        backgroundColor: '#10b981',
      },
      {
        label: 'Total',
        data: deptPerformance.map(d => d.total),
        backgroundColor: '#e2e8f0',
      }
    ]
  };

  const trendChartData = {
    labels: data.monthlyTrend?.map(t => {
      const date = new Date();
      date.setMonth(t._id.month - 1);
      return date.toLocaleString('default', { month: 'short' });
    }) || [],
    datasets: [
      {
        label: 'Complaints',
        data: data.monthlyTrend?.map(t => t.count) || [],
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
      }
    ]
  };

  return (
    <RoleLayout title="System Administration Hub" role="super_admin">
      <div className="space-y-6">
        {/* Admin Header — premium gradient with pattern overlay */}
        <div className="relative overflow-hidden p-6 bg-gradient-to-r from-red-600 via-rose-600 to-orange-500 rounded-3xl text-white shadow-glow">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='1'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E\")" }} />
          <div className="relative">
            <h2 className="text-2xl font-display font-bold">System Administration</h2>
            <p className="text-red-100 text-sm mt-1">
              Nodal oversight portal — monitor performance across all departments.
            </p>
          </div>
        </div>

        {/* Primary Stats Grid — glassmorphism cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {primaryCards.map((card, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.07 }}
              className="relative overflow-hidden card p-5 hover:shadow-lg transition-shadow"
            >
              <div className={`absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-10 blur-2xl ${card.color.split(' ')[0]}`} />
              <div className="relative">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center mb-3 ${card.color}`}>
                  {card.icon}
                </div>
                <p className="text-3xl font-display font-bold text-slate-800 dark:text-white">{card.value}</p>
                <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mt-0.5">{card.label}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* User Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {userCards.map((card, idx) => (
            <div key={idx} className="card p-4 flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${card.color}`}>{card.icon}</div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{card.label}</p>
                <p className="text-2xl font-display font-bold text-slate-800 dark:text-white">{card.value ?? '—'}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Trend & Department Performance */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="card p-6 min-h-[300px]">
                <h3 className="font-display font-bold text-base text-slate-800 dark:text-white mb-4">Monthly Trend</h3>
                <div className="h-64">
                  <Line 
                    data={trendChartData} 
                    options={{ maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }} 
                  />
                </div>
              </div>

              <div className="card p-6 min-h-[300px]">
                <h3 className="font-display font-bold text-base text-slate-800 dark:text-white mb-4">Department Load</h3>
                <div className="h-64">
                  <Bar 
                    data={deptChartData} 
                    options={{ maintainAspectRatio: false, scales: { x: { stacked: true }, y: { stacked: false, beginAtZero: true } } }} 
                  />
                </div>
              </div>
            </div>

            {/* Category Breakdown */}
            <div className="card p-6">
              <h3 className="font-display font-bold text-base text-slate-800 dark:text-white mb-4">
                Grievance Category Volume
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {categoryBreakdown.map((cat, i) => (
                  <div key={i} className="p-3 bg-slate-50 dark:bg-gray-800/40 rounded-xl space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-700 dark:text-slate-300">{cat._id}</span>
                      <span className="text-slate-500">{cat.count} tickets</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-gray-700 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-primary-500 h-full" style={{ width: `${(cat.count / summary.total) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Most Active Department */}
            {mostActiveDept && (
              <div className="card p-6 space-y-3 border-l-4 border-primary-500">
                <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-1.5">
                  <TrendingUp size={16} className="text-primary-500" /> Most Active Department
                </h3>
                <div className="space-y-1">
                  <p className="text-2xl font-display font-black text-slate-800 dark:text-white">{mostActiveDept.code}</p>
                  <p className="text-xs text-slate-500">{mostActiveDept.name}</p>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{mostActiveDept.total}</span> total complaints
                    · <span className="text-emerald-600 font-semibold">{mostActiveDept.resolved}</span> resolved
                  </p>
                </div>
              </div>
            )}

            {/* Most Supported Complaint */}
            {mostSupported && (
              <div
                className="card p-6 space-y-3 cursor-pointer hover:border-primary-300 dark:hover:border-primary-700 transition-colors border-l-4 border-amber-400"
                onClick={() => navigate(`/complaints/${mostSupported._id}`)}
              >
                <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-1.5">
                  <ThumbsUp size={16} className="text-amber-500" /> Most Supported Complaint
                </h3>
                <div>
                  <p className="text-xs text-slate-400 font-mono mb-1">{mostSupported.complaintId}</p>
                  <p className="font-semibold text-sm text-slate-800 dark:text-white line-clamp-2">{mostSupported.title}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="flex items-center gap-1 text-xs font-bold text-primary-600">
                      <ThumbsUp size={12} /> {mostSupported.supportCount} supports
                    </span>
                    <StatusBadge status={mostSupported.status} />
                  </div>
                </div>
              </div>
            )}

            {/* Escalated Queue Widget */}
            <div className="card p-6 space-y-4">
              <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white flex items-center gap-1.5">
                <ShieldAlert className="text-red-500" size={18} /> High Priority Escalations
              </h3>
              <div className="space-y-3">
                {recentEscalated.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">No escalated tickets. ✅</p>
                ) : (
                  recentEscalated.map((c) => (
                    <div
                      key={c._id}
                      onClick={() => navigate(`/complaints/${c._id}`)}
                      className="p-3 border border-red-100 dark:border-red-950/40 bg-red-500/5 hover:bg-red-500/10 rounded-xl cursor-pointer transition-colors space-y-1"
                    >
                      <div className="flex justify-between items-center text-[10px] font-semibold">
                        <span className="text-slate-400">{c.complaintId}</span>
                        <span className="text-red-500 uppercase">L{c.escalationLevel} Escalation</span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 dark:text-white line-clamp-1">{c.title}</p>
                      <p className="text-[10px] text-slate-400">Dept: {c.department?.code}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Satisfaction Score */}
            <div className="card p-6 text-center space-y-2">
              <h3 className="font-semibold text-slate-500 text-xs uppercase tracking-wider">Avg Citizen Satisfaction</h3>
              <div className="text-4xl font-display font-black text-slate-800 dark:text-white">★ {avgRating || '0.0'}</div>
              <p className="text-[10px] text-slate-400">Across all verified resolutions</p>
            </div>

            {/* Quick Links */}
            <div className="card p-6 space-y-3">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white">Management Tasks</h3>
              <div className="space-y-2">
                <Link to="/admin/departments" className="btn btn-outline btn-sm w-full justify-start text-xs font-semibold">
                  🏢 Manage Departments
                </Link>
                <Link to="/admin/users" className="btn btn-outline btn-sm w-full justify-start text-xs font-semibold">
                  👥 User Accounts & RBAC
                </Link>
                <Link to="/admin/analytics" className="btn btn-outline btn-sm w-full justify-start text-xs font-semibold">
                  📊 Analytics Reports
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RoleLayout>
  );
}
