import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { registerUser, clearError } from '../../redux/slices/authSlice';
import { Eye, EyeOff, UserPlus, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const STEPS_ILLUSTRATION = [
  { step: '01', title: 'Report', desc: 'Snap a photo and describe the problem', icon: '📸' },
  { step: '02', title: 'Route', desc: 'AI instantly assigns to the right department', icon: '🤖' },
  { step: '03', title: 'Track', desc: 'Monitor resolution in real-time', icon: '📡' },
  { step: '04', title: 'Resolved!', desc: 'Rate the service and close the loop', icon: '✅' },
];

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector(s => s.auth);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const password = watch('password');

  const onSubmit = async (data) => {
    dispatch(clearError());
    const result = await dispatch(registerUser({ name: data.name, email: data.email, password: data.password, phone: data.phone }));
    if (registerUser.fulfilled.match(result)) navigate('/citizen/dashboard', { replace: true });
  };

  const inputClass = "w-full rounded-2xl border border-slate-700 bg-slate-800/80 px-4 py-3.5 text-white placeholder-slate-600 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all";

  return (
    <div className="min-h-screen flex bg-slate-950 overflow-hidden">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-col w-[50%] relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900" />
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-emerald-600/15 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-teal-500/15 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1.5s' }} />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

        <div className="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-lg shadow-emerald-500/30">SC</div>
            <span className="text-white font-display font-bold text-2xl tracking-tight">SmartCivic</span>
          </div>

          <motion.div className="mt-auto mb-10" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <p className="text-emerald-400 font-semibold text-sm uppercase tracking-widest mb-4">Join as a Citizen</p>
            <h1 className="text-5xl font-display font-black text-white leading-[1.1] mb-6">
              Be the change<br />
              <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent">your city needs.</span>
            </h1>
            <p className="text-slate-400 leading-relaxed max-w-sm">
              Join thousands of active citizens making their neighborhoods better through transparent, AI-powered civic reporting.
            </p>
          </motion.div>

          {/* How it works */}
          <div className="space-y-4">
            <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">How it works</p>
            {STEPS_ILLUSTRATION.map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.12 }}
                className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-500/15 border border-emerald-500/20 rounded-2xl flex items-center justify-center text-lg shrink-0">{s.icon}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 text-[10px] font-bold">{s.step}</span>
                    <span className="text-white text-sm font-bold">{s.title}</span>
                  </div>
                  <p className="text-slate-500 text-xs">{s.desc}</p>
                </div>
                {i < STEPS_ILLUSTRATION.length - 1 && <ArrowRight size={14} className="text-slate-700" />}
              </motion.div>
            ))}
          </div>

          {/* Testimonial */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
            className="mt-8 bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-white text-sm font-semibold mb-2">"SmartCivic resolved my pothole complaint in just 3 days!"</p>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white text-[10px] font-bold">N</div>
              <p className="text-slate-400 text-xs">Neha Singh · New Delhi Resident</p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-10 overflow-y-auto">
        <motion.div className="w-full max-w-[420px]" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold">SC</div>
            <span className="font-display font-bold text-white text-xl">SmartCivic</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-display font-bold text-white mb-2">Create account</h2>
            <p className="text-slate-500">Register as a citizen to start reporting issues</p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl mb-6 text-red-400 text-sm">
                <AlertCircle size={16} className="shrink-0" /> {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-400 mb-2">Full Name</label>
              <input id="reg-name" type="text" placeholder="Arjun Sharma" className={inputClass}
                {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Min 2 characters' } })} />
              {errors.name && <p className="text-red-400 text-xs mt-1.5">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-400 mb-2">Email Address</label>
              <input id="reg-email" type="email" placeholder="you@example.com" className={inputClass}
                {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' } })} />
              {errors.email && <p className="text-red-400 text-xs mt-1.5">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-400 mb-2">Phone <span className="text-slate-600 font-normal">(optional)</span></label>
              <input id="reg-phone" type="tel" placeholder="+91 9876543210" className={inputClass}
                {...register('phone')} />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-400 mb-2">Password</label>
              <div className="relative">
                <input id="reg-password" type={showPassword ? 'text' : 'password'} placeholder="Min. 6 characters"
                  className={inputClass + ' pr-12'}
                  {...register('password', { required: 'Password required', minLength: { value: 6, message: 'Min 6 characters' } })} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1.5">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-400 mb-2">Confirm Password</label>
              <div className="relative">
                <input id="reg-confirm-password" type={showConfirm ? 'text' : 'password'} placeholder="Re-enter password"
                  className={inputClass + ' pr-12'}
                  {...register('confirmPassword', { required: 'Please confirm password', validate: v => v === password || 'Passwords do not match' })} />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors">
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-red-400 text-xs mt-1.5">{errors.confirmPassword.message}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3.5 mt-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/25 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]">
              {loading ? (
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : <><UserPlus size={18} /> Create Account</>}
            </button>
          </form>

          <p className="text-center text-slate-500 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-emerald-400 font-bold hover:text-emerald-300 transition-colors">Sign in</Link>
          </p>

          <p className="text-center text-slate-700 text-xs mt-4 leading-relaxed">
            By registering, you agree to our Terms of Service.<br />
            Complaint data is used solely for civic issue resolution.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
