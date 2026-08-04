import { useState, useEffect } from 'react';
import { RoleLayout } from '../../layouts/AppLayout';
import api from '../../services/api';
import { User, Shield, Search, RefreshCw, Trash2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', {
        params: { search, role, page: currentPage, limit: 15 }
      });
      setUsers(data.users || []);
    } catch (err) {
      toast.error('Failed to load user list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [currentPage, role]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    loadUsers();
  };

  const handleToggleActive = async (userObj) => {
    const updatedStatus = !userObj.isActive;
    try {
      await api.put(`/users/${userObj._id}`, { isActive: updatedStatus });
      toast.success(`User account ${updatedStatus ? 'activated' : 'deactivated'}`);
      loadUsers();
    } catch (err) {
      toast.error('Failed to update user status');
    }
  };

  const roleBadges = {
    citizen: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
    officer: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    dept_admin: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
    super_admin: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  };

  return (
    <RoleLayout title="User Account Management" role="super_admin">
      <div className="space-y-6">
        {/* Filters/Search Bar */}
        <div className="card p-5">
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-500">Search Accounts</label>
              <div className="relative mt-1">
                <input
                  id="user-search"
                  type="text"
                  placeholder="Search user name, email, employee ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input text-xs pl-9"
                />
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500">System Role</label>
              <select
                id="user-role"
                value={role}
                onChange={(e) => { setRole(e.target.value); setCurrentPage(1); }}
                className="form-select text-xs mt-1"
              >
                <option value="">All Roles</option>
                <option value="citizen">Citizen</option>
                <option value="officer">Field Officer</option>
                <option value="dept_admin">Department Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
          </form>
        </div>

        {/* Directory Table */}
        {loading ? (
          <div className="skeleton h-64 w-full" />
        ) : users.length === 0 ? (
          <div className="card p-12 text-center text-slate-500">
            <User className="mx-auto mb-3 text-slate-300" size={48} />
            <p className="font-semibold text-slate-700 dark:text-slate-300">No users matched query</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>User Details</th>
                  <th>Role</th>
                  <th>Department / ID</th>
                  <th className="text-center">Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div className="font-bold text-slate-800 dark:text-white text-sm">{u.name}</div>
                      <div className="text-xs text-slate-400">{u.email}</div>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${roleBadges[u.role] || ''}`}>
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      {u.department ? (
                        <div>
                          <div className="font-semibold text-xs text-slate-700 dark:text-slate-300">{u.department.name}</div>
                          {u.employeeId && <span className="text-[10px] text-slate-400">ID: {u.employeeId}</span>}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">N/A</span>
                      )}
                    </td>
                    <td className="text-center">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => handleToggleActive(u)}
                        className={`btn btn-sm ${u.isActive ? 'btn-outline border-red-200 text-red-600 hover:bg-red-50' : 'btn-success'} text-[11px] font-semibold`}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </RoleLayout>
  );
}
