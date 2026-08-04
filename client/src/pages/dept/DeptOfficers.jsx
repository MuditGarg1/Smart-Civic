import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { RoleLayout } from '../../layouts/AppLayout';
import api from '../../services/api';
import { User, Phone, CheckCircle2, Star, Trash2, Plus, ShieldAlert, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

export default function DeptOfficers() {
  const { user } = useSelector(s => s.auth);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { name: '', email: '', password: '', phone: '', employeeId: '' }
  });

  const loadOfficers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users/officers');
      setOfficers(data.officers || []);
    } catch (err) {
      toast.error('Failed to load field agents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfficers();
  }, []);

  const handleCreateOfficer = async (data) => {
    setSubmitting(true);
    try {
      await api.post('/users', {
        ...data,
        role: 'officer',
        department: user?.department?._id || user?.department,
      });
      toast.success('Field Agent added successfully!');
      setShowAddModal(false);
      reset();
      loadOfficers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create officer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Are you sure you want to deactivate this field agent?')) return;
    try {
      await api.put(`/users/${id}`, { isActive: false });
      toast.success('Agent status updated');
      loadOfficers();
    } catch (err) {
      toast.error('Failed to update agent status');
    }
  };

  return (
    <RoleLayout title="Field Officers Directory" role="dept_admin">
      <div className="space-y-6">
        {/* Header Action Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-xl font-display font-bold text-slate-800 dark:text-white">Active Field Agents</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage duty officers, track progress, and assign new tasks.</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="btn-primary btn-md shrink-0">
            <Plus size={16} /> Add Field Agent
          </button>
        </div>

        {/* Directory Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map(n => <div key={n} className="skeleton h-48 w-full" />)}
          </div>
        ) : officers.length === 0 ? (
          <div className="card p-12 text-center text-slate-500">
            <User className="mx-auto mb-3 text-slate-300" size={48} />
            <p className="font-semibold text-slate-700 dark:text-slate-300">No field agents registered yet</p>
            <p className="text-xs text-slate-400 mt-1">Add officers to start assigning civic grievances for field inspection.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {officers.map((off) => (
              <div key={off._id} className="card p-5 space-y-4 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center font-bold">
                      {off.name[0]}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-white text-sm">{off.name}</h4>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{off.employeeId || 'AGENT'}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDeactivate(off._id)} className="text-slate-400 hover:text-red-500 transition-colors p-1" title="Deactivate Agent">
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <p className="flex items-center gap-1.5 truncate">📧 {off.email}</p>
                  {off.phone && <p className="flex items-center gap-1.5"><Phone size={12} /> {off.phone}</p>}
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-gray-800 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium">Assigned</span>
                    <p className="font-bold text-slate-700 dark:text-white mt-0.5">{off.complaintsCount || 0}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium">Resolved</span>
                    <p className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{off.resolvedCount || 0}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium">Rating</span>
                    <p className="font-bold text-amber-500 mt-0.5 flex items-center justify-center gap-0.5">
                      ★ {off.avgRating ? off.avgRating.toFixed(1) : '0.0'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modal: Add Field Agent */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="card w-full max-w-md p-6 space-y-4 bg-white dark:bg-gray-900 animate-slide-up">
              <div className="flex justify-between items-center border-b pb-3 dark:border-gray-800">
                <h3 className="font-display font-bold text-lg text-slate-800 dark:text-white">Add Field Agent</h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit(handleCreateOfficer)} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500">Agent Name</label>
                  <input
                    id="officer-name"
                    type="text"
                    placeholder="E.g. Ramesh Patel"
                    className="form-input text-xs mt-1"
                    {...register('name', { required: 'Name is required' })}
                  />
                  {errors.name && <p className="form-error text-[10px]">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Employee ID</label>
                  <input
                    id="officer-empid"
                    type="text"
                    placeholder="E.g. OFF-PWD-023"
                    className="form-input text-xs mt-1"
                    {...register('employeeId', { required: 'Employee ID is required' })}
                  />
                  {errors.employeeId && <p className="form-error text-[10px]">{errors.employeeId.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Official Email</label>
                  <input
                    id="officer-email"
                    type="email"
                    placeholder="ramesh.patel@pwd.gov.in"
                    className="form-input text-xs mt-1"
                    {...register('email', { required: 'Email is required' })}
                  />
                  {errors.email && <p className="form-error text-[10px]">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Contact Number</label>
                  <input
                    id="officer-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    className="form-input text-xs mt-1"
                    {...register('phone', { required: 'Phone number is required' })}
                  />
                  {errors.phone && <p className="form-error text-[10px]">{errors.phone.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500">Temporary Password</label>
                  <input
                    id="officer-password"
                    type="password"
                    placeholder="Min. 6 characters"
                    className="form-input text-xs mt-1"
                    {...register('password', { required: 'Password required', minLength: { value: 6, message: 'Min 6 characters' } })}
                  />
                  {errors.password && <p className="form-error text-[10px]">{errors.password.message}</p>}
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t dark:border-gray-800">
                  <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary btn-sm">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary btn-sm">{submitting ? 'Creating...' : 'Register Agent'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </RoleLayout>
  );
}
