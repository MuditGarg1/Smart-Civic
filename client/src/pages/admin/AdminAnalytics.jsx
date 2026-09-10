import { useState, useEffect } from 'react';
import { RoleLayout } from '../../layouts/AppLayout';
import api from '../../services/api';
import {
  FileDown, Filter, TrendingUp, AlertTriangle, CheckCircle2,
  Brain, Activity, Sparkles, RefreshCw, BarChart3, Award,
  Zap, Shield, Info, ChevronRight, Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

// ─── Icon map for AI insights returned from server ────────────────────────────
const ICON_MAP = {
  TrendingUp: TrendingUp,
  AlertTriangle: AlertTriangle,
  CheckCircle: CheckCircle2,
  Activity: Activity,
  Brain: Brain,
  Award: Award,
};

// ─── Severity color/style map ─────────────────────────────────────────────────
const SEVERITY_STYLE = {
  Critical: {
    border: 'border-red-500/30',
    bg: 'bg-red-500/5 dark:bg-red-900/10',
    badge: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
    icon: 'text-red-500',
    dot: 'bg-red-500',
    bar: 'from-red-500 to-rose-500',
  },
  High: {
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/5 dark:bg-amber-900/10',
    badge: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
    icon: 'text-amber-500',
    dot: 'bg-amber-500',
    bar: 'from-amber-500 to-orange-500',
  },
  Moderate: {
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/5 dark:bg-blue-900/10',
    badge: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
    icon: 'text-blue-500',
    dot: 'bg-blue-400',
    bar: 'from-blue-500 to-cyan-500',
  },
  Low: {
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/5 dark:bg-emerald-900/10',
    badge: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
    icon: 'text-emerald-500',
    dot: 'bg-emerald-500',
    bar: 'from-emerald-500 to-teal-500',
  },
};

const InsightCard = ({ insight, index }) => {
  const style = SEVERITY_STYLE[insight.severity] || SEVERITY_STYLE.Low;
  const IconComponent = ICON_MAP[insight.icon] || Zap;
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      className={`rounded-2xl border p-4 ${style.border} ${style.bg} cursor-pointer transition-all hover:shadow-md`}
      onClick={() => setExpanded(e => !e)}
    >
      <div className="flex items-start gap-3">
        <div className={`p-2.5 rounded-xl bg-white dark:bg-gray-900 shadow-sm shrink-0 ${style.icon}`}>
          <IconComponent size={18} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-bold text-slate-800 dark:text-white text-sm">{insight.title}</h4>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${style.badge}`}>
                {insight.severity}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 px-2 py-0.5 rounded-lg">
                {insight.metric}
              </span>
              <ChevronRight
                size={16}
                className={`text-slate-400 transition-transform ${expanded ? 'rotate-90' : ''}`}
              />
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{insight.description}</p>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className={`mt-3 pt-3 border-t ${style.border}`}>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1">
                <Zap size={11} /> Recommended Action
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-gray-900/50 p-2.5 rounded-xl">
                {insight.action}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default function AdminAnalytics() {
  const [departments, setDepartments] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [generating, setGenerating] = useState(false);
  const [reportData, setReportData] = useState(null);

  // AI Insights state
  const [insights, setInsights] = useState([]);
  const [insightsMeta, setInsightsMeta] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('insights'); // 'insights' | 'reports'

  useEffect(() => {
    api.get('/departments')
      .then(({ data }) => setDepartments(data.departments || []))
      .catch(err => console.error('Failed to load departments', err));

    loadInsights();
  }, []);

  const loadInsights = async () => {
    setInsightsLoading(true);
    try {
      const { data } = await api.get('/ai/insights');
      if (data.success) {
        setInsights(data.insights || []);
        setInsightsMeta(data.meta);
      }
    } catch (err) {
      console.error('Failed to load AI insights', err);
      toast.error('Could not load AI insights');
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const { data } = await api.get('/complaints', {
        params: {
          department: deptFilter,
          status: statusFilter,
          category: categoryFilter,
          limit: 100,
        }
      });
      setReportData(data.complaints || []);
      toast.success(`Generated report with ${data.complaints?.length || 0} tickets`);
    } catch (err) {
      toast.error('Failed to query custom data');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadCSV = () => {
    if (!reportData || reportData.length === 0) {
      toast.error('No data available to export');
      return;
    }
    const headers = ['Complaint ID', 'Category', 'Sub-Category', 'Title', 'Status', 'Priority', 'Citizen', 'Department', 'Officer', 'City', 'Area', 'Created At'];
    const rows = reportData.map(c => [
      c.complaintId,
      c.category,
      c.subCategory,
      c.title.replace(/"/g, '""'),
      c.status,
      c.priority,
      c.citizen?.name || 'N/A',
      c.department?.code || 'N/A',
      c.assignedOfficer?.name || 'N/A',
      c.location?.city || 'N/A',
      c.location?.area || 'N/A',
      new Date(c.createdAt).toLocaleDateString('en-IN')
    ]);
    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SmartCivic_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <RoleLayout title="Civic Analytics & AI Insights" role="super_admin">
      <div className="space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-display font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Brain size={22} className="text-primary-500" />
              Analytics & AI Insights
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Rule-based AI agent analyzes live complaint data to surface governance insights.
            </p>
          </div>
          {insightsMeta && (
            <div className="text-[10px] text-slate-400 text-right shrink-0">
              <p>Based on {insightsMeta.totalComplaints} complaints</p>
              <p className="text-slate-300 dark:text-slate-600">
                Updated {new Date(insightsMeta.generatedAt).toLocaleTimeString('en-IN')}
              </p>
            </div>
          )}
        </div>

        {/* Section Toggle */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-gray-800/60 rounded-2xl w-fit">
          {[
            { id: 'insights', label: 'AI Insights', icon: <Sparkles size={14} /> },
            { id: 'reports', label: 'Custom Reports', icon: <BarChart3 size={14} /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                activeSection === tab.id
                  ? 'bg-white dark:bg-gray-900 text-slate-800 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* ─── AI INSIGHTS TAB ─────────────────────────────────────────────── */}
        {activeSection === 'insights' && (
          <div className="space-y-6">
            {/* AI Agent Banner */}
            <div className="relative overflow-hidden p-5 rounded-3xl bg-gradient-to-r from-violet-600 via-primary-600 to-cyan-600 text-white">
              <div className="absolute inset-0 opacity-10"
                style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23fff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")" }}
              />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Brain size={20} className="text-white/80" />
                    <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full">AI AGENT ACTIVE</span>
                  </div>
                  <h3 className="font-display font-bold text-lg">Smart Civic Intelligence Engine</h3>
                  <p className="text-white/80 text-xs mt-1 max-w-md">
                    Our rule-based AI agent continuously analyzes complaint patterns, SLA performance, and escalation trends to provide actionable governance insights — no API key required.
                  </p>
                </div>
                <button
                  onClick={loadInsights}
                  className="shrink-0 flex items-center gap-1.5 bg-white/20 hover:bg-white/30 border border-white/30 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
                >
                  <RefreshCw size={13} className={insightsLoading ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Meta stats */}
            {insightsMeta && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Total Complaints', value: insightsMeta.totalComplaints, icon: <Database size={16} />, color: 'text-blue-500' },
                  { label: 'Resolution Rate', value: `${insightsMeta.resolutionRate}%`, icon: <CheckCircle2 size={16} />, color: 'text-emerald-500' },
                  { label: 'Escalated', value: insightsMeta.escalatedCount, icon: <AlertTriangle size={16} />, color: 'text-red-500' },
                  { label: 'Top Issue', value: insightsMeta.topCategory || 'N/A', icon: <TrendingUp size={16} />, color: 'text-amber-500' },
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="card p-4"
                  >
                    <div className={`${stat.color} mb-2`}>{stat.icon}</div>
                    <p className="text-xl font-display font-bold text-slate-800 dark:text-white">{stat.value}</p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">{stat.label}</p>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Insight cards */}
            {insightsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(n => (
                  <div key={n} className="skeleton h-24 w-full rounded-2xl" />
                ))}
              </div>
            ) : insights.length === 0 ? (
              <div className="card p-12 text-center">
                <Brain className="mx-auto mb-3 text-slate-300" size={40} />
                <p className="font-semibold text-slate-700 dark:text-slate-300">No insights available yet</p>
                <p className="text-xs text-slate-400 mt-1">Add more complaint data to enable AI analysis.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles size={12} className="text-primary-500" />
                    {insights.length} AI-Generated Insights — click to expand actions
                  </p>
                  <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-gray-800 px-2 py-1 rounded-lg flex items-center gap-1">
                    <Shield size={10} />
                    Offline Rule Engine
                  </span>
                </div>
                {insights.map((insight, index) => (
                  <InsightCard key={index} insight={insight} index={index} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── CUSTOM REPORTS TAB ────────────────────────────────────────────── */}
        {activeSection === 'reports' && (
          <div className="space-y-6">
            {/* Query parameters form */}
            <div className="card p-6">
              <h3 className="font-semibold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <Filter size={16} /> Filter Segment
              </h3>
              <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="text-xs font-semibold text-slate-500">Department</label>
                  <select
                    id="analytics-dept"
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="form-select text-xs mt-1"
                  >
                    <option value="">All Departments</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>{d.code} — {d.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Category</label>
                  <select
                    id="analytics-category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="form-select text-xs mt-1"
                  >
                    <option value="">All Categories</option>
                    {['Road','Water','Electricity','Sanitation','Drainage','Infrastructure','Parks','Traffic','Others'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Ticket Status</label>
                  <select
                    id="analytics-status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="form-select text-xs mt-1"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="assigned_dept">Dept Assigned</option>
                    <option value="assigned_officer">Officer Assigned</option>
                    <option value="inspection">Inspection</option>
                    <option value="wip">Work In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <button type="submit" disabled={generating} className="btn-primary btn-md w-full">
                  {generating ? 'Querying...' : 'Generate Segment'}
                </button>
              </form>
            </div>

            {/* Results segment */}
            {reportData && (
              <div className="card p-6 space-y-4">
                <div className="flex justify-between items-center border-b pb-3 dark:border-gray-800">
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-white text-sm">Query Results ({reportData.length} records)</h4>
                    <p className="text-[10px] text-slate-400">Data loaded successfully. Export file is ready.</p>
                  </div>
                  <button
                    onClick={handleDownloadCSV}
                    className="btn-success btn-sm flex items-center gap-1.5 font-bold"
                  >
                    <FileDown size={14} /> Download CSV
                  </button>
                </div>

                {reportData.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    No matching records found for selected filters.
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-96">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-slate-400 border-b dark:border-gray-800 font-semibold">
                          <th className="text-left py-2">ID</th>
                          <th className="text-left py-2">Category</th>
                          <th className="text-left py-2">Title</th>
                          <th className="text-left py-2">Status</th>
                          <th className="text-right py-2">Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.slice(0, 15).map((row) => (
                          <tr key={row._id} className="border-b last:border-b-0 border-slate-100 dark:border-gray-800/50">
                            <td className="py-2 font-bold">{row.complaintId}</td>
                            <td className="py-2">{row.category}</td>
                            <td className="py-2 truncate max-w-[200px]">{row.title}</td>
                            <td className="py-2 capitalize">{row.status.replace('_', ' ')}</td>
                            <td className="text-right py-2">{new Date(row.createdAt).toLocaleDateString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {reportData.length > 15 && (
                      <p className="text-[10px] text-slate-400 text-center pt-3">
                        Showing first 15 records. Download CSV for full dataset.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </RoleLayout>
  );
}
