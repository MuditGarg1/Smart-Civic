import { 
  Route, Trash2, Droplets, Zap, Waves, Building2, TreePine, TrafficCone,
  Upload, Search, UserCheck, Calendar, Hammer, CheckCircle2, ShieldCheck, XCircle, AlertOctagon,
  RefreshCw, ClipboardList, Package, ArrowDown, ArrowRight, ArrowUp
} from 'lucide-react';

export const COMPLAINT_CATEGORIES = {
  Road: {
    label: 'Road',
    icon: Route,
    color: '#F97316',
    department: 'PWD',
    subCategories: ['Pothole', 'Broken Road', 'Road Crack', 'Bridge Damage', 'Road Waterlogging'],
  },
  Sanitation: {
    label: 'Sanitation',
    icon: Trash2,
    color: '#22C55E',
    department: 'SANITATION',
    subCategories: ['Garbage Overflow', 'Illegal Dumping', 'Dead Animal', 'Open Defecation', 'Dirty Public Toilet'],
  },
  Water: {
    label: 'Water',
    icon: Droplets,
    color: '#3B82F6',
    department: 'JALBOARD',
    subCategories: ['Water Leakage', 'Water Supply Issue', 'Sewage Overflow', 'Contaminated Water', 'No Water Supply'],
  },
  Electricity: {
    label: 'Electricity',
    icon: Zap,
    color: '#EAB308',
    department: 'DISCOM',
    subCategories: ['Broken Street Light', 'Electric Pole Damage', 'Fallen Wire', 'Power Outage', 'Sparking Wire'],
  },
  Drainage: {
    label: 'Drainage',
    icon: Waves,
    color: '#6366F1',
    department: 'DRAINAGE',
    subCategories: ['Blocked Drain', 'Flooding', 'Waterlogging', 'Open Manhole', 'Sewage Backflow'],
  },
  Infrastructure: {
    label: 'Infrastructure',
    icon: Building2,
    color: '#8B5CF6',
    department: 'INFRASTRUCTURE',
    subCategories: ['Broken Bench', 'Damaged Bus Stop', 'Broken Traffic Signal', 'Damaged Footpath', 'Broken Railing'],
  },
  Parks: {
    label: 'Parks',
    icon: TreePine,
    color: '#10B981',
    department: 'PARKS',
    subCategories: ['Grass Maintenance', 'Broken Equipment', 'Garbage in Park', 'Broken Fountain', 'Encroachment'],
  },
  Traffic: {
    label: 'Traffic',
    icon: TrafficCone,
    color: '#EF4444',
    department: 'TRAFFIC',
    subCategories: ['Broken Signal', 'Missing Sign Board', 'Road Marking Issue', 'Illegal Parking', 'Traffic Jam'],
  },
  Others: {
    label: 'Others',
    icon: ClipboardList,
    color: '#6B7280',
    department: 'OTHERS',
    subCategories: ['Others'],
  },
};

export const STATUS_CONFIG = {
  pending: { label: 'Submitted', color: '#F59E0B', bg: '#FEF3C7', icon: Upload, step: 0 },
  assigned_dept: { label: 'Under Review', color: '#3B82F6', bg: '#EFF6FF', icon: Search, step: 1 },
  assigned_officer: { label: 'Assigned', color: '#6366F1', bg: '#EEF2FF', icon: UserCheck, step: 2 },
  inspection: { label: 'Inspection Scheduled', color: '#8B5CF6', bg: '#F5F3FF', icon: Calendar, step: 3 },
  wip: { label: 'Work In Progress', color: '#F97316', bg: '#FFF7ED', icon: Hammer, step: 4 },
  resolved: { label: 'Resolved', color: '#10B981', bg: '#D1FAE5', icon: CheckCircle2, step: 5 },
  verified: { label: 'Closed', color: '#059669', bg: '#D1FAE5', icon: ShieldCheck, step: 6 },
  rejected: { label: 'Rejected', color: '#EF4444', bg: '#FEE2E2', icon: XCircle, step: -1 },
  escalated: { label: 'Escalated', color: '#DC2626', bg: '#FEE2E2', icon: AlertOctagon, step: -1 },
};

export const NOTE_TYPE_CONFIG = {
  status_change: { label: 'Status Update', color: '#6B7280', icon: RefreshCw },
  inspection_update: { label: 'Inspection Update', color: '#8B5CF6', icon: Search },
  work_progress: { label: 'Work Progress', color: '#F97316', icon: Hammer },
  materials_required: { label: 'Materials Required', color: '#EAB308', icon: Package },
  estimated_completion: { label: 'Estimated Completion', color: '#3B82F6', icon: Calendar },
  final_resolution: { label: 'Final Resolution', color: '#10B981', icon: CheckCircle2 },
};

export const PRIORITY_CONFIG = {
  low: { label: 'Low', color: '#6B7280', icon: ArrowDown },
  medium: { label: 'Medium', color: '#F59E0B', icon: ArrowRight },
  high: { label: 'High', color: '#F97316', icon: ArrowUp },
  critical: { label: 'Critical', color: '#EF4444', icon: Zap },
};

export const SEVERITY_OPTIONS = [
  { value: 'low', label: 'Low — Minor inconvenience', color: 'bg-green-500' },
  { value: 'medium', label: 'Medium — Needs attention', color: 'bg-yellow-500' },
  { value: 'high', label: 'High — Significant impact', color: 'bg-orange-500' },
  { value: 'critical', label: 'Critical — Emergency / Safety risk', color: 'bg-red-500' },
];

export const ROLE_CONFIG = {
  citizen: { label: 'Citizen', color: '#3B82F6', redirectTo: '/citizen/dashboard' },
  officer: { label: 'Officer', color: '#8B5CF6', redirectTo: '/officer/dashboard' },
  dept_admin: { label: 'Dept Admin', color: '#F97316', redirectTo: '/dept/dashboard' },
  super_admin: { label: 'Super Admin', color: '#EF4444', redirectTo: '/admin/dashboard' },
};

const API_ORIGIN = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

export const getMediaUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
};
