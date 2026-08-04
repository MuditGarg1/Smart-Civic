import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDeptStats } from '../../redux/slices/departmentSlice';
import { RoleLayout } from '../../layouts/AppLayout';
import { AlertCircle, Clock, FileText, CheckCircle2, Star, TrendingUp, ShieldAlert, CalendarCheck } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function DeptDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { stats, loading } = useSelector((s) => s.departments);

  useEffect(() => {
    if (user?.department?._id || user?.department) {
      dispatch(fetchDeptStats('mine'));
    }
  }, [dispatch, user]);

  if (loading || !stats) {
    return (
      <RoleLayout title="Department Dashboard" role="dept_admin">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" />
        </div>
      </RoleLayout>
    );
  }

  const { stats: summary, categoryBreakdown = [], officerPerformance = [], avgRating, totalRatings, department } = stats;

  const statCards = [
    { label: 'Pending/New', value: summary.pending, icon: <Clock size={20} />, color: 'bg-amber-500/10 text-amber-500' },
    { label: 'In Progress', value: (summary.wip || 0) + (summary.inspection || 0), icon: <TrendingUp size={20} />, color: 'bg-indigo-500/10 text-indigo-500' },
    { label: 'Resolved', value: summary.resolved, icon: <CheckCircle2 size={20} />, color: 'bg-emerald-500/10 text-emerald-500' },
    { label: 'Resolved Today', value: summary.resolvedToday ?? 0, icon: <CalendarCheck size={20} />, color: 'bg-cyan-500/10 text-cyan-500' },
  ];

  return (
    <RoleLayout title={`${department?.name || 'Department'} Admin Hub`} role="dept_admin">
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="p-6 bg-gradient-to-r from-orange-600 to-amber-500 rounded-3xl text-white shadow-glow">
          <h2 className="text-2xl font-display font-bold">Welcome, Department Admin</h2>
          <p className="text-orange-100 text-sm mt-1">
            Managing tickets for <strong>{department?.fullName}</strong>. Review and assign field agents to incoming complaints.
          </p>
        </div>

        {/* Stats Summary Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {statCards.map((card, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="card p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-slate-500 dark:text-slate-400 text-xs font-medium">{card.label}</p>
                <p className="text-3xl font-display font-bold text-slate-800 dark:text-white mt-1">{card.value}</p>
              </div>
              <div className={`p-3 rounded-2xl ${card.color}`}>{card.icon}</div>
            </motion.div>
          ))}
        </div>

        {/* Breakdown section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Category Breakdown & Officer Performance */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6">
              <h3 className="font-display font-bold text-base text-slate-800 dark:text-white mb-4">
                Grievance Issues Breakdown
              </h3>
              <div className="space-y-3.5">
                {categoryBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-400">No categorised tickets reported.</p>
                ) : (
                  categoryBreakdown.map((item, idx) => (
                    <div key={idx}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-700 dark:text-slate-300">{item._id}</span>
                        <span className="text-slate-500">{item.count} tickets</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-primary-500 h-full rounded-full transition-all duration-700"
                          style={{ width: `${summary.total > 0 ? (item.count / summary.total) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Officer Performance Table */}
            <div className="card p-6">
              <h3 className="font-display font-bold text-base text-slate-800 dark:text-white mb-4">
                Field Agent Leaderboard
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs font-bold text-slate-400 border-b dark:border-gray-800">
                      <th className="text-left py-2 font-semibold">Agent Name</th>
                      <th className="text-center py-2 font-semibold">Assigned</th>
                      <th className="text-center py-2 font-semibold">Resolved</th>
                      <th className="text-center py-2 font-semibold">Rate</th>
                      <th className="text-right py-2 font-semibold">Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {officerPerformance.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-xs text-slate-400 py-4">
                          No field agents active.
                        </td>
                      </tr>
                    ) : (
                      officerPerformance.map((off, i) => (
                        <tr key={i} className="border-b last:border-b-0 border-slate-100 dark:border-gray-800/50">
                          <td className="py-3 font-semibold text-slate-800 dark:text-white">{off.name}</td>
                          <td className="text-center py-3">{off.total}</td>
                          <td className="text-center py-3 text-emerald-600 dark:text-emerald-400 font-semibold">{off.resolved}</td>
                          <td className="text-center py-3">
                            <span className="text-xs font-semibold">
                              {off.total > 0 ? Math.round((off.resolved / off.total) * 100) : 0}%
                            </span>
                          </td>
                          <td className="text-right py-3 text-amber-500 font-bold">
                            ★ {off.avgRating ? off.avgRating.toFixed(1) : '0.0'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Escalations banner */}
            {(summary.escalated > 0) ? (
              <div className="card p-6 bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400">
                <div className="flex gap-3">
                  <ShieldAlert size={24} className="shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm">Escalated Grievances ({summary.escalated})</h4>
                    <p className="text-xs opacity-90 mt-1">
                      Tickets pending over 3 days are flagged. Act immediately to avoid Super Admin escalation.
                    </p>
                    <Link to="/dept/complaints?status=escalated" className="inline-block mt-3 text-xs font-bold underline hover:no-underline">
                      Action Escalations →
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="card p-5 bg-emerald-500/5 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                <p className="text-sm font-semibold">✅ No Escalations</p>
                <p className="text-xs mt-1 opacity-80">All complaints are being handled within SLA.</p>
              </div>
            )}

            {/* Satisfaction Card */}
            <div className="card p-6 text-center space-y-2">
              <h3 className="font-semibold text-slate-500 text-xs uppercase tracking-wider">Citizen Satisfaction</h3>
              <div className="text-4xl font-display font-black text-slate-800 dark:text-white flex items-center justify-center gap-1">
                ★ {avgRating || '0.0'}
              </div>
              <p className="text-xs text-slate-400">From {totalRatings || 0} citizen reviews</p>
            </div>

            {/* Quick links */}
            <div className="card p-6 space-y-3">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white">Quick Tasks</h3>
              <div className="space-y-2">
                <Link to="/dept/complaints" className="btn btn-outline btn-sm w-full justify-start text-xs font-semibold">
                  📋 View Grievance Queue
                </Link>
                <Link to="/dept/officers" className="btn btn-outline btn-sm w-full justify-start text-xs font-semibold">
                  👷 Manage Field Agents
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RoleLayout>
  );
}
