import { formatDistanceToNow, format } from 'date-fns';
import { STATUS_CONFIG, NOTE_TYPE_CONFIG } from '../../utils/constants';
import { motion } from 'framer-motion';
import { Pin, ClipboardList, Package, Calendar } from 'lucide-react';

const NoteTypeBadge = ({ noteType }) => {
  if (!noteType || noteType === 'status_change') return null;
  const cfg = NOTE_TYPE_CONFIG[noteType] || { label: noteType, color: '#6B7280', icon: Pin };
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold mt-1"
      style={{ backgroundColor: `${cfg.color}18`, color: cfg.color, border: `1px solid ${cfg.color}40` }}
    >
      <cfg.icon size={12} /> {cfg.label}
    </span>
  );
};

const TimelineItem = ({ item, isLast, index }) => {
  const cfg = STATUS_CONFIG[item.status] || { icon: Pin, color: '#6B7280' };
  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      className="flex gap-4 group"
    >
      {/* Connector */}
      <div className="flex flex-col items-center">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm transition-transform group-hover:scale-110 duration-300"
          style={{ backgroundColor: `${cfg.color}15`, border: `2px solid ${cfg.color}40`, color: cfg.color }}
        >
          <cfg.icon size={20} />
        </div>
        {!isLast && <div className="w-0.5 flex-1 bg-slate-100 dark:bg-gray-800 my-1 min-h-[2rem] rounded-full" />}
      </div>
      {/* Content */}
      <div className="pb-5 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">{item.message}</p>
            <NoteTypeBadge noteType={item.noteType} />

            {item.remarks && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 italic bg-slate-50 dark:bg-gray-800/50 px-2 py-1 rounded-lg">
                "{item.remarks}"
              </p>
            )}

            {/* Extra officer note fields */}
            {item.materialsRequired && (
              <div className="mt-1.5 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded-lg">
                <span className="font-semibold shrink-0 flex items-center gap-1"><Package size={14} /> Materials:</span>
                <span>{item.materialsRequired}</span>
              </div>
            )}
            {item.estimatedCompletion && (
              <div className="mt-1 flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-lg">
                <span className="font-semibold flex items-center gap-1"><Calendar size={14} /> Est. Completion:</span>
                <span>{format(new Date(item.estimatedCompletion), 'dd MMM yyyy')}</span>
              </div>
            )}

            {item.updatedByName && (
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">by {item.updatedByName}</p>
            )}
            {item.images && item.images.length > 0 && (
              <div className="flex gap-2 mt-2 flex-wrap">
                {item.images.map((img, i) => (
                  <img
                    key={i}
                    src={`http://localhost:5000${img}`}
                    alt="proof"
                    className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-gray-700 cursor-pointer hover:scale-105 transition-transform"
                    onClick={() => window.open(`http://localhost:5000${img}`, '_blank')}
                  />
                ))}
              </div>
            )}
          </div>
          <span className="text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap flex-shrink-0">
            {item.timestamp ? formatDistanceToNow(new Date(item.timestamp), { addSuffix: true }) : ''}
          </span>
        </div>
      </div>
    </motion.div>
  );
};

const ComplaintTimeline = ({ timeline = [] }) => {
  if (!timeline.length) return (
    <div className="text-center py-8 text-slate-400 flex flex-col items-center">
      <ClipboardList size={32} className="mb-2 opacity-50" />
      <p className="text-sm">No timeline events yet</p>
    </div>
  );
  return (
    <div className="space-y-0 pt-2">
      {[...timeline].reverse().map((item, idx) => (
        <TimelineItem key={item._id || idx} item={item} isLast={idx === timeline.length - 1} index={idx} />
      ))}
    </div>
  );
};

export default ComplaintTimeline;
