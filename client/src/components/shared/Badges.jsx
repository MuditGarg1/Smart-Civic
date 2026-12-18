import { AlertCircle } from 'lucide-react';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '../../utils/constants';

export const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { label: status || 'Unknown', color: '#6B7280', bg: '#F3F4F6', icon: AlertCircle };
  const Icon = cfg.icon || AlertCircle;
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold"
      style={{ backgroundColor: cfg.bg, color: cfg.color }}
    >
      <Icon size={14} />
      {cfg.label}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const cfg = PRIORITY_CONFIG[priority] || { label: priority || 'Normal', color: '#6B7280', icon: AlertCircle };
  const Icon = cfg.icon || AlertCircle;
  const cls = `priority-${priority || 'medium'}`;
  return (
    <span className={`badge ${cls}`}>
      <Icon size={14} />
      {cfg.label}
    </span>
  );
};

export const CategoryBadge = ({ category, icon: Icon, color }) => (
  <span
    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
    style={{ backgroundColor: `${color}20`, color }}
  >
    {Icon && <Icon size={14} />} {category}
  </span>
);
