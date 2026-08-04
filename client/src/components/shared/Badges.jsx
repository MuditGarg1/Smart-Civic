import { STATUS_CONFIG, PRIORITY_CONFIG } from '../../utils/constants';

export const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { label: status, color: '#6B7280', bg: '#F3F4F6' };
  return (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold"
      style={{ backgroundColor: cfg.bg, color: cfg.color }}
    >
      <cfg.icon size={14} />
      {cfg.label}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const cfg = PRIORITY_CONFIG[priority] || { label: priority, color: '#6B7280' };
  const cls = `priority-${priority}`;
  return (
    <span className={`badge ${cls}`}>
      <cfg.icon size={14} />
      {cfg.label}
    </span>
  );
};

export const CategoryBadge = ({ category, icon: Icon, color }) => (
  <span
    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
    style={{ backgroundColor: `${color}20`, color }}
  >
    <Icon size={14} /> {category}
  </span>
);
