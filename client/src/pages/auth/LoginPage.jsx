import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { loginUser, clearError } from '../../redux/slices/authSlice';
import { ROLE_CONFIG } from '../../utils/constants';
import { Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const DEMO_ACCOUNTS = [
  { role: 'super_admin', email: 'admin@smartcivic.in', label: 'Super Admin', color: 'bg-red-500', icon: '👑' },
  { role: 'dept_admin', email: 'pwd.admin@smartcivic.in', label: 'Dept Admin (PWD)', color: 'bg-orange-500', icon: '🏛️' },
  { role: 'officer', email: 'officer1@smartcivic.in', label: 'Officer', color: 'bg-purple-500', icon: '👷' },
  { role: 'citizen', email: 'citizen@smartcivic.in', label: 'Citizen', color: 'bg-blue-500', icon: '👤' },
];

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector(s => s.auth);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    dispatch(clearError());
    const result = await dispatch(loginUser(data));
    if (loginUser.fulfilled.match(result)) {
      const user = result.payload.user;
      const redirect = ROLE_CONFIG[user.role]?.redirectTo || '/citizen/dashboard';
      navigate(redirect, { replace: true });
    }
  };

  const fillDemo = (acc) => {
    setValue('email', acc.email);
    setValue('password', 'Admin@123');
  };

  return (
    <div className="min-h-screen flex bg-slate-950">
      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-br from-primary-900 via-civic-900 to-slate-900 p-12 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-20 -left-20 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -right-20 w-96 h-96 bg-civic-500/10 rounded-full blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-civic-500 rounded-2xl flex items-center justify-center text-white font-bold">SC</div>
            <span className="text-white font-display font-bold text-2xl">SmartCivic</span>
          </div>
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <h1 className="text-5xl font-display font-black text-white leading-tight mb-6">
              Report. Track.<br />
              <span className="bg-gradient-to-r from-primary-400 to-cyan-400 bg-clip-text text-transparent">Resolve.</span>
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed">
              India's smart civic complaint management platform. Connect citizens with government departments for faster resolution.
            </p>
          </motion.div>
        </div>

        {/* Stats */}
        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[{ val: '10K+', label: 'Complaints Resolved' }, { val: '9', label: 'Departments' }, { val: '4.3★', label: 'Citizen Rating' }].map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}
              className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center backdrop-blur-sm">
              <p className="text-2xl font-display font-bold text-white">{s.val}</p>
              <p className="text-xs text-slate-400 mt-1">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-civic-600 rounded-xl flex items-center justify-center text-white font-bold">SC</div>
            <span className="font-display font-bold text-white text-xl">SmartCivic</span>
          </div>

          <h2 className="text-3xl font-display font-bold text-white mb-1">Welcome back</h2>
          <p className="text-slate-400 mb-8">Sign in to your account to continue</p>

          {error && (
            <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/30 rounded-xl mb-6 text-red-400 text-sm">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="form-label text-slate-300">Email Address</label>
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                className="form-input bg-slate-800 border-slate-700 text-white placeholder-slate-500 focus:border-primary-500"
                {...register('email', { required: 'Email is required' })}
              />
              {errors.email && <p className="form-error">{errors.email.message}</p>}
            </div>

            <div>
              <label className="form-label text-slate-300">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="form-input bg-slate-800 border-slate-700 text-white placeholder-slate-500 focus:border-primary-500 pr-12"
                  {...register('password', { required: 'Password is required' })}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={loading} className="btn-primary btn-lg w-full">
              {loading ? (
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : <><LogIn size={18} /> Sign In</>}
            </button>
          </form>

          <p className="text-center text-slate-400 text-sm mt-6">
            New to SmartCivic?{' '}
            <Link to="/register" className="text-primary-400 font-semibold hover:text-primary-300 transition-colors">
              Create account
            </Link>
          </p>

          {/* Demo accounts */}
          <div className="mt-8 p-4 bg-slate-800/50 rounded-2xl border border-slate-700">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">🎯 Demo Accounts (click to fill)</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(acc => (
                <button key={acc.role} onClick={() => fillDemo(acc)}
                  className="flex items-center gap-2 p-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl text-left transition-colors group">
                  <span className={`w-6 h-6 ${acc.color} rounded-lg flex items-center justify-center text-xs`}>{acc.icon}</span>
                  <span className="text-xs text-slate-300 font-medium group-hover:text-white">{acc.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 mt-2 text-center">Password: Admin@123</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
