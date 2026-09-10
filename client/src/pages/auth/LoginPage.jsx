import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { loginUser, clearError } from '../../redux/slices/authSlice';
import { ROLE_CONFIG } from '../../utils/constants';
import { Eye, EyeOff, LogIn, AlertCircle, Zap, Shield, Users, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DEMO_ACCOUNTS = [
  { role: 'super_admin', email: 'admin@smartcivic.in', label: 'Super Admin', gradient: 'from-red-500 to-orange-500', icon: '👑' },
  { role: 'dept_admin', email: 'pwd.admin@smartcivic.in', label: 'Dept Admin', gradient: 'from-orange-500 to-amber-500', icon: '🏛️' },
  { role: 'officer', email: 'officer1@smartcivic.in', label: 'Field Officer', gradient: 'from-violet-500 to-purple-500', icon: '👷' },
  { role: 'citizen', email: 'citizen@smartcivic.in', label: 'Citizen', gradient: 'from-blue-500 to-cyan-500', icon: '👤' },
];

const FEATURES = [
  { icon: Zap, title: 'AI-Powered Routing', desc: 'Complaints auto-classified and routed to the right department' },
  { icon: Shield, title: 'Transparent Tracking', desc: 'Real-time updates at every step of resolution' },
  { icon: Users, title: 'Community Support', desc: 'Upvote issues that affect your neighborhood' },
  { icon: TrendingUp, title: 'Data Analytics', desc: 'Insights that help departments prioritize effectively' },
];

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector(s => s.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [activeDemoRole, setActiveDemoRole] = useState(null);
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
    setActiveDemoRole(acc.role);
  };

  return (
    <div className="min-h-screen flex bg-slate-950 overflow-hidden">
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col w-[55%] relative overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-primary-950 to-slate-900" />
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] bg-primary-600/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-cyan-500/15 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-[40%] left-[30%] w-[300px] h-[300px] bg-violet-500/10 rounded-full blur-[80px] animate-pulse" style={{ animationDelay: '2s' }} />
        </div>

        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

        <div className="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary-400 to-cyan-500 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-lg shadow-primary-500/30">SC</div>
            <span className="text-white font-display font-bold text-2xl tracking-tight">SmartCivic</span>
            <span className="ml-2 px-2 py-0.5 bg-primary-500/20 border border-primary-500/30 rounded-full text-primary-400 text-[10px] font-bold uppercase tracking-widest">Beta</span>
          </div>

          {/* Main headline */}
          <motion.div className="mt-auto mb-auto" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <p className="text-primary-400 font-semibold text-sm uppercase tracking-widest mb-4">India's Smart Civic Platform</p>
            <h1 className="text-5xl xl:text-6xl font-display font-black text-white leading-[1.1] mb-6">
              Report.<br />
              Track.<br />
              <span className="bg-gradient-to-r from-primary-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">Resolve.</span>
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed max-w-md">
              Connect citizens directly with Indian government departments for faster, transparent civic issue resolution.
            </p>

            {/* Feature list */}
            <div className="mt-10 grid grid-cols-2 gap-4">
              {FEATURES.map((f, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.1 }}
                  className="flex items-start gap-3 bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm hover:bg-white/10 transition-colors">
                  <div className="w-8 h-8 bg-primary-500/20 rounded-xl flex items-center justify-center shrink-0">
                    <f.icon size={16} className="text-primary-400" />
                  </div>
                  <div>
                    <p className="text-white text-xs font-bold">{f.title}</p>
                    <p className="text-slate-500 text-[11px] mt-0.5 leading-snug">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Stats bar */}
          <div className="grid grid-cols-3 gap-4">
            {[{ val: '10K+', label: 'Complaints Resolved' }, { val: '9', label: 'Govt Departments' }, { val: '4.3★', label: 'Citizen Rating' }].map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.1 }}
                className="text-center bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
                <p className="text-2xl font-display font-black text-white">{s.val}</p>
                <p className="text-[11px] text-slate-500 mt-1">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-10 overflow-y-auto">
        <motion.div className="w-full max-w-[420px]" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
          
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-cyan-600 rounded-xl flex items-center justify-center text-white font-bold">SC</div>
            <span className="font-display font-bold text-white text-xl">SmartCivic</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-display font-bold text-white mb-2">Welcome back 👋</h2>
            <p className="text-slate-500">Sign in to continue to your dashboard</p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl mb-6 text-red-400 text-sm">
                <AlertCircle size={16} className="shrink-0" /> {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-400 mb-2">Email Address</label>
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-slate-700 bg-slate-800/80 px-4 py-3.5 text-white placeholder-slate-600 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none transition-all"
                {...register('email', { required: 'Email is required' })}
              />
              {errors.email && <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1"><AlertCircle size={12} />{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-400 mb-2">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-800/80 px-4 py-3.5 text-white placeholder-slate-600 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none transition-all pr-12"
                  {...register('password', { required: 'Password is required' })}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1"><AlertCircle size={12} />{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 text-white font-bold rounded-2xl shadow-lg shadow-primary-500/25 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]">
              {loading ? (
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : <><LogIn size={18} /> Sign In</>}
            </button>
          </form>

          <p className="text-center text-slate-500 text-sm mt-6">
            New to SmartCivic?{' '}
            <Link to="/register" className="text-primary-400 font-bold hover:text-primary-300 transition-colors">
              Create free account
            </Link>
          </p>

          {/* Demo accounts */}
          <div className="mt-8 p-5 bg-slate-800/50 border border-slate-700/50 rounded-2xl">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              Demo Accounts — click to fill
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(acc => (
                <button key={acc.role} onClick={() => fillDemo(acc)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl text-left transition-all duration-200 border ${
                    activeDemoRole === acc.role 
                      ? 'bg-slate-600 border-primary-500/50 scale-[1.02]' 
                      : 'bg-slate-700/50 border-slate-700 hover:bg-slate-700 hover:border-slate-600'
                  }`}>
                  <div className={`w-8 h-8 bg-gradient-to-br ${acc.gradient} rounded-xl flex items-center justify-center text-sm shadow-sm`}>{acc.icon}</div>
                  <div>
                    <p className="text-xs text-white font-semibold leading-tight">{acc.label}</p>
                    <p className="text-[10px] text-slate-500">Admin@123</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
