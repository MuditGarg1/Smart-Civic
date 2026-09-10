import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { RoleLayout } from '../../layouts/AppLayout';
import { StatusBadge, PriorityBadge } from '../../components/shared/Badges';
import api from '../../services/api';
import { AlertCircle, Clock, FileText, CheckCircle2, Star, Calendar, ArrowRight, Shield, Timer, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { StatCardSkeleton, CardSkeleton } from '../../components/shared/Skeletons';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function OfficerDashboard() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/officer/mine')
      .then(({ data }) => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load officer stats', err);
        setLoading(false);
      });
  }, []);

  if (loading || !data) {
    return (
      <RoleLayout title="Field Officer Dashboard" role="officer">
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(4)].map((_, i) => <StatCardSkeleton key={i} />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              {[...Array(3)].map((_, i) => <CardSkeleton key={i} />)}
            </div>
          </div>
        </div>
      </RoleLayout>
    );
  }

  const { stats, recentComplaints = [], officer } = data;

  const statCards = [
    { label: 'Total Assigned', value: stats.total, icon: <FileText size={20} />, color: 'bg-blue-500/10 text-blue-500' },
    { label: 'Pending Action', value: stats.pending, icon: <Clock size={20} />, color: 'bg-amber-500/10 text-amber-500' },
    { label: 'Active Repairs', value: stats.active, icon: <Clock size={20} />, color: 'bg-indigo-500/10 text-indigo-500' },
    { label: 'Completed', value: stats.resolved, icon: <CheckCircle2 size={20} />, color: 'bg-emerald-500/10 text-emerald-500' },
  ];

  const chartData = {
    labels: ['Active WIP', 'Resolved', 'Pending'],
    datasets: [{
      data: [stats.active, stats.resolved, stats.pending],
      backgroundColor: ['#3b82f6', '#10b981', '#f59e0b'],
      borderWidth: 0,
      hoverOffset: 4
    }]
  };

  const avgResHours = stats.avgResolutionHours;
  const avgResDisplay = avgResHours !== null && avgResHours !== undefined
    ? avgResHours >= 24
      ? `${(avgResHours / 24).toFixed(1)} days`
      : `${avgResHours} hrs`
    : 'N/A';

  return (
    <RoleLayout title="Field Operations Hub" role="officer">
      <div className="space-y-6">
        {/* Officer Welcome Header — premium gradient with pattern overlay */}
        <div className="relative overflow-hidden p-6 bg-gradient-to-r from-purple-600 via-indigo-600 to-primary-600 rounded-3xl text-white shadow-glow flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='1'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E\")" }} />
          <div className="relative">
            <h2 className="text-2xl font-display font-bold">Duty Agent: {officer?.name}</h2>
            <p className="text-purple-100 text-sm mt-1">
              Employee ID: <strong>{officer?.employeeId || 'OFF-AGENT'}</strong>
              {' | '}Department: <strong>{user?.department?.name || 'Municipal Corp'}</strong>
            </p>
          </div>
          <div className="relative flex items-center gap-3">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-3 rounded-2xl flex items-center gap-1.5 shrink-0 shadow-lg">
              <Star className="fill-amber-400 text-amber-400" size={18} />
              <span className="font-bold text-sm">{officer?.avgRating?.toFixed(1) || '0.0'} Score</span>
            </div>
          </div>
        </div>

        {/* Stats Grid — glassmorphism cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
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

        {/* Average Resolution Time */}
        <div className="card p-5 flex items-center gap-4 bg-gradient-to-r from-violet-500/5 to-purple-500/5 border border-violet-500/10">
          <div className="p-3 rounded-2xl bg-violet-500/10 text-violet-500 shadow-inner">
            <Timer size={22} />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Average Resolution Time</p>
            <p className="text-2xl font-display font-bold text-slate-800 dark:text-white">{avgResDisplay}</p>
            <p className="text-xs text-slate-400 mt-0.5">from assignment to resolution</p>
          </div>
          {avgResHours !== null && avgResHours <= 48 && (
            <div className="ml-auto px-3 py-1.5 bg-emerald-100 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs font-semibold flex items-center gap-1 shadow-sm">
              <CheckCircle2 size={14} /> On Track
            </div>
          )}
        </div>

        {/* Main assignments area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Work Orders */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">Active Task Queue</h3>
              <Link to="/officer/complaints" className="text-primary-600 hover:text-primary-700 text-sm font-semibold flex items-center gap-1">
                View Queue <ArrowRight size={14} />
              </Link>
            </div>

            {recentComplaints.length === 0 ? (
              <div className="card p-8 text-center text-slate-500">
                <AlertCircle className="mx-auto mb-3 text-slate-400" size={32} />
                <p className="font-semibold text-slate-700 dark:text-white">No active work orders</p>
                <p className="text-xs mt-1">You are all caught up on your assigned field work.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentComplaints.map((c) => (
                  <motion.div
                    key={c._id}
                    onClick={() => navigate(`/complaints/${c._id}`)}
                    className="card-hover p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-400">{c.complaintId}</span>
                        <StatusBadge status={c.status} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <h4 className="font-bold text-slate-800 dark:text-white text-sm line-clamp-1">{c.title}</h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1"><MapPin size={10} /> {c.location?.address}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 self-end sm:self-center flex items-center gap-1">
                      <Calendar size={10} /> {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            {/* Workload Chart */}
            <div className="card p-6 min-h-[300px]">
              <h3 className="font-display font-bold text-slate-800 dark:text-white text-sm mb-4">Workload Distribution</h3>
              {(stats.active === 0 && stats.resolved === 0 && stats.pending === 0) ? (
                <div className="h-48 flex items-center justify-center text-slate-400 text-xs text-center px-4">
                  No assignments yet. You're clear!
                </div>
              ) : (
                <div className="h-48 relative">
                  <Doughnut 
                    data={chartData} 
                    options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 6, font: { size: 10 } } } } }} 
                  />
                </div>
              )}
            </div>

            {/* SOP guidelines card */}
          <div className="card p-6 space-y-4">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-1.5">
              <Shield size={16} className="text-primary-600" /> Nodal SOP Rules
            </h3>
            <div className="space-y-3 text-xs text-slate-500 dark:text-slate-400">
              <p>
                <strong>1. Site Inspection:</strong> Visit the location within 24 hours of assignment and update the status to "Inspection Scheduled".
              </p>
              <p>
                <strong>2. Progress Notes:</strong> Add regular work progress notes with materials used and estimated completion dates.
              </p>
              <p>
                <strong>3. Proof Submission:</strong> For resolving a ticket, uploading "After" photographs is mandatory.
              </p>
              <p>
                <strong>4. Service SLA:</strong> Standard repair timelines require resolution within 7 days. Tickets older than 3 days are auto-escalated.
              </p>
            </div>
          </div>
          </div>
        </div>
      </div>
    </RoleLayout>
  );
}
