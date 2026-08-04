import { useState, useEffect } from 'react';
import { RoleLayout } from '../../layouts/AppLayout';
import api from '../../services/api';
import { Settings, Plus, User, Mail, ShieldAlert, X, Activity } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { name: '', email: '', password: '', phone: '', employeeId: '' }
  });

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/departments');
      setDepartments(data.departments || []);
    } catch (err) {
      toast.error('Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleCreateAdmin = async (data) => {
    setSubmitting(true);
    try {
      await api.post('/users', {
        ...data,
        role: 'dept_admin',
        department: selectedDept._id,
      });
      toast.success(`Registered Admin for ${selectedDept.name}`);
      setShowAdminModal(false);
      reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to register admin');
    } finally {
      setSubmitting(false);
    }
  };

  const openAdminModal = (dept) => {
    setSelectedDept(dept);
    setShowAdminModal(true);
  };

  return (
    <RoleLayout title="Departments and Nodal Units" role="super_admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-display font-bold text-slate-800 dark:text-white">Central Departments Registry</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure Indian department connections, and onboard official admins.</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map(n => <div key={n} className="skeleton h-48 w-full" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {departments.map((dept) => (
              <div key={dept._id} className="card p-5 space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{dept.icon || '🏛️'}</span>
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-white text-sm">{dept.name}</h4>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{dept.fullName}</p>
                    </div>
                  </div>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: `${dept.colorCode}20`, color: dept.colorCode }}
                  >
                    {dept.code}
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {dept.description}
                </p>

                {/* Dept Stats bar */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-gray-800/40 p-3 rounded-xl text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium">Tickets</span>
                    <p className="font-bold text-slate-800 dark:text-white text-xs mt-0.5">{dept.stats?.totalComplaints || 0}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium">Pending</span>
                    <p className="font-bold text-amber-600 dark:text-amber-400 text-xs mt-0.5">{dept.stats?.pending || 0}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium">Resolved</span>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400 text-xs mt-0.5">{dept.stats?.resolved || 0}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2">
                  <span className="text-[10px] text-slate-400 font-medium">📞 Hotline: {dept.contactPhone || '1912'}</span>
                  <button
                    onClick={() => openAdminModal(dept)}
                    className="btn btn-outline btn-sm text-[11px] font-bold flex items-center gap-1"
                  >
                    <Plus size={10} /> Add Dept Admin
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal: Create Department Admin */}
        {showAdminModal && selectedDept && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="card w-full max-w-md p-6 space-y-4 bg-white dark:bg-gray-900 animate-slide-up">
              <div className="flex justify-between items-center border-b pb-3 dark:border-gray-800">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-800 dark:text-white">Register Dept Admin</h3>
                  <p className="text-[10px] text-slate-400 font-semibold">{selectedDept.name} ({selectedDept.code})</p>
                </div>
                <button onClick={() => setShowAdminModal(false)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit(handleCreateAdmin)} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500">Admin Full Name</label>
                  <input
                    id="dept-admin-name"
                    type="text"
                    placeholder="E.g. Priya Sharma"
                    className="form-input text-xs mt-1"
                    {...register('name', { required: 'Name is required' })}
                  />
                  {errors.name && <p className="form-error text-[10px]">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Employee/Officer ID</label>
                  <input
                    id="dept-admin-empid"
                    type="text"
                    placeholder="E.g. EMP-PWD-A12"
                    className="form-input text-xs mt-1"
                    {...register('employeeId', { required: 'Employee ID is required' })}
                  />
                  {errors.employeeId && <p className="form-error text-[10px]">{errors.employeeId.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Official Email</label>
                  <input
                    id="dept-admin-email"
                    type="email"
                    placeholder="priya.sharma@pwd.gov.in"
                    className="form-input text-xs mt-1"
                    {...register('email', { required: 'Email is required' })}
                  />
                  {errors.email && <p className="form-error text-[10px]">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Hotline Number</label>
                  <input
                    id="dept-admin-phone"
                    type="tel"
                    placeholder="E.g. +91 99990 00002"
                    className="form-input text-xs mt-1"
                    {...register('phone')}
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Login Password</label>
                  <input
                    id="dept-admin-password"
                    type="password"
                    placeholder="Min. 6 characters"
                    className="form-input text-xs mt-1"
                    {...register('password', { required: 'Password required', minLength: { value: 6, message: 'Min 6 characters' } })}
                  />
                  {errors.password && <p className="form-error text-[10px]">{errors.password.message}</p>}
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t dark:border-gray-800">
                  <button type="button" onClick={() => setShowAdminModal(false)} className="btn btn-secondary btn-sm">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary btn-sm">{submitting ? 'Creating...' : 'Register Admin'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </RoleLayout>
  );
}
