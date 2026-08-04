import { STATUS_CONFIG } from '../../utils/constants';
import { motion } from 'framer-motion';
import { XCircle, AlertOctagon } from 'lucide-react';

const STEPS = [
  'pending', 'assigned_dept', 'assigned_officer', 'inspection', 'wip', 'resolved', 'verified'
];

const StatusTracker = ({ currentStatus }) => {
  const currentStep = STATUS_CONFIG[currentStatus]?.step ?? 0;
  const isRejected = currentStatus === 'rejected';
  const isEscalated = currentStatus === 'escalated';

  if (isRejected || isEscalated) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className={`flex items-center gap-3 p-5 rounded-2xl border ${isRejected ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/30 text-red-700 dark:text-red-400' : 'bg-rose-50 dark:bg-rose-900/10 border-rose-200 dark:border-rose-900/30 text-rose-700 dark:text-rose-400'}`}
      >
        <span className="bg-white dark:bg-black/20 p-2 rounded-xl shadow-sm">
          {isRejected ? <XCircle size={32} /> : <AlertOctagon size={32} />}
        </span>
        <div>
          <p className="font-bold text-lg">{isRejected ? 'Complaint Rejected' : 'High Priority Escalation'}</p>
          <p className="text-sm opacity-80 mt-0.5">{isRejected ? 'This complaint did not meet criteria and was closed.' : 'This has been escalated beyond standard SLA limits.'}</p>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="relative py-4">
      {/* Background Line */}
      <div className="absolute top-9 left-6 right-6 h-1 bg-slate-100 dark:bg-gray-800 rounded-full" />
      
      {/* Progress Line */}
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="absolute top-9 left-6 h-1 bg-gradient-to-r from-primary-400 to-civic-500 rounded-full"
        style={{ width: `${(currentStep / (STEPS.length - 1)) * (100 - (10 / STEPS.length))}%` }}
      />
      
      <div className="flex items-start justify-between relative z-10">
        {STEPS.map((step, idx) => {
          const cfg = STATUS_CONFIG[step];
          const isDone = idx <= currentStep;
          const isCurrent = idx === currentStep;
          return (
            <div key={step} className="flex flex-col items-center gap-2 flex-1 group">
              <motion.div
                initial={false}
                animate={{ 
                  scale: isCurrent ? 1.15 : 1,
                  backgroundColor: isDone ? cfg.color : undefined
                }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={`w-11 h-11 rounded-2xl flex items-center justify-center text-lg font-bold transition-all duration-500 ${
                  isDone 
                    ? 'text-white shadow-glow shadow-primary-500/30' 
                    : 'bg-white dark:bg-gray-900 text-slate-300 dark:text-slate-600 border-2 border-slate-100 dark:border-gray-800'
                } ${isCurrent ? 'ring-4 ring-primary-100 dark:ring-primary-900/40' : ''}`}
              >
                {isDone ? <cfg.icon size={20} /> : <span className="text-xs font-semibold">{idx + 1}</span>}
              </motion.div>
              <div className="text-center px-1">
                <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                  isCurrent ? 'text-primary-600 dark:text-primary-400' : isDone ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400 dark:text-slate-600'
                }`}>
                  {cfg.label}
                </span>
                {isCurrent && (
                  <motion.span 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="text-[9px] text-primary-500 font-medium block mt-0.5"
                  >
                    Current Phase
                  </motion.span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatusTracker;
