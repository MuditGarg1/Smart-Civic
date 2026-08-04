import { useState, useEffect } from 'react';
import { RoleLayout } from '../../layouts/AppLayout';
import api from '../../services/api';
import { FileDown, Calendar, Database, ShieldAlert, BarChart3, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminAnalytics() {
  const [departments, setDepartments] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [generating, setGenerating] = useState(false);
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    api.get('/departments')
      .then(({ data }) => setDepartments(data.departments || []))
      .catch(err => console.error('Failed to load departments', err));
  }, []);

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
    <RoleLayout title="Civic Reports & Export" role="super_admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-display font-bold text-slate-800 dark:text-white">Custom Analytics Reports</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Export raw CSV databases, segment by officer, location, or department.</p>
          </div>
        </div>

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
                <option value="Road">Road</option>
                <option value="Water">Water</option>
                <option value="Electricity">Electricity</option>
                <option value="Sanitation">Sanitation</option>
                <option value="Drainage">Drainage</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Parks">Parks</option>
                <option value="Traffic">Traffic</option>
                <option value="Others">Others</option>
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
                <p className="text-[10px] text-slate-400">Data loaded successfully and structured. Export file is ready.</p>
              </div>
              <button
                onClick={handleDownloadCSV}
                className="btn-success btn-sm flex items-center gap-1.5 font-bold"
              >
                <FileDown size={14} /> Download CSV Data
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
                      <th className="text-left py-2 font-semibold">ID</th>
                      <th className="text-left py-2 font-semibold">Category</th>
                      <th className="text-left py-2 font-semibold">Title</th>
                      <th className="text-left py-2 font-semibold">Status</th>
                      <th className="text-right py-2 font-semibold">Created Date</th>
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
                  <p className="text-[10px] text-slate-400 text-center pt-3">Showing first 15 records. Download CSV for full dataset.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </RoleLayout>
  );
}
