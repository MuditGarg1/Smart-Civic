import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { registerUser, clearError } from '../../redux/slices/authSlice';
import { Eye, EyeOff, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector(s => s.auth);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm();

  const password = watch('password');

  const onSubmit = async (data) => {
    dispatch(clearError());
    const result = await dispatch(registerUser({ name: data.name, email: data.email, password: data.password, phone: data.phone }));
    if (registerUser.fulfilled.match(result)) navigate('/citizen/dashboard', { replace: true });
  };

  const features = [
    'Report civic issues with photos',
    'Auto GPS location capture',
    'Real-time complaint tracking',
    'Direct routing to correct department',
    'Rate and verify resolutions',
  ];

  return (
    <div className="min-h-screen flex bg-slate-950">
      {/* Left Panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-gradient-to-br from-emerald-900 via-teal-900 to-slate-900 p-12 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center text-white font-bold">SC</div>
            <span className="text-white font-display font-bold text-2xl">SmartCivic</span>
          </div>
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <h1 className="text-4xl font-display font-black text-white leading-tight mb-6">
              Be the change<br />
              <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">your city needs</span>
            </h1>
            <p className="text-slate-400 mb-8">Join thousands of active citizens making their neighborhoods better.</p>
            <div className="space-y-3">
              {features.map((f, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1 }}
                  className="flex items-center gap-3 text-slate-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <span className="text-sm">{f}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
        <div className="relative z-10 bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
          <p className="text-white font-semibold mb-1">"SmartCivic resolved my pothole complaint in just 3 days!"</p>
          <p className="text-slate-400 text-sm">— Neha Singh, New Delhi Resident</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 overflow-y-auto">
        <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white font-bold">SC</div>
            <span className="font-display font-bold text-white text-xl">SmartCivic</span>
          </div>

          <h2 className="text-3xl font-display font-bold text-white mb-1">Create account</h2>
          <p className="text-slate-400 mb-8">Register as a citizen to start reporting issues</p>

          {error && (
            <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/30 rounded-xl mb-6 text-red-400 text-sm">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="form-label text-slate-300">Full Name</label>
              <input id="reg-name" type="text" placeholder="Arjun Sharma"
                className="form-input bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Min 2 characters' } })} />
              {errors.name && <p className="form-error">{errors.name.message}</p>}
            </div>
            <div>
              <label className="form-label text-slate-300">Email Address</label>
              <input id="reg-email" type="email" placeholder="you@example.com"
                className="form-input bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                {...register('email', { required: 'Email is required', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' } })} />
              {errors.email && <p className="form-error">{errors.email.message}</p>}
            </div>
            <div>
              <label className="form-label text-slate-300">Phone Number <span className="text-slate-500 font-normal">(optional)</span></label>
              <input id="reg-phone" type="tel" placeholder="+91 9876543210"
                className="form-input bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                {...register('phone')} />
            </div>
            <div>
              <label className="form-label text-slate-300">Password</label>
              <div className="relative">
                <input id="reg-password" type={showPassword ? 'text' : 'password'} placeholder="Min. 6 characters"
                  className="form-input bg-slate-800 border-slate-700 text-white placeholder-slate-500 pr-12"
                  {...register('password', { required: 'Password required', minLength: { value: 6, message: 'Min 6 characters' } })} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password.message}</p>}
            </div>
            <div>
              <label className="form-label text-slate-300">Confirm Password</label>
              <input id="reg-confirm-password" type="password" placeholder="Re-enter password"
                className="form-input bg-slate-800 border-slate-700 text-white placeholder-slate-500"
                {...register('confirmPassword', { required: 'Please confirm password', validate: v => v === password || 'Passwords do not match' })} />
              {errors.confirmPassword && <p className="form-error">{errors.confirmPassword.message}</p>}
            </div>

            <button type="submit" disabled={loading} className="btn-success btn-lg w-full mt-2">
              {loading ? (
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : <><UserPlus size={18} /> Create Account</>}
            </button>
          </form>

          <p className="text-center text-slate-400 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-400 font-semibold hover:text-primary-300">Sign in</Link>
          </p>

          <p className="text-center text-slate-600 text-xs mt-4">
            By registering, you agree to our Terms of Service and Privacy Policy. <br />
            Complaint data is used solely for civic issue resolution.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
