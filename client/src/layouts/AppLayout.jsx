import { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../redux/slices/authSlice';
import NotificationBell from '../components/shared/NotificationBell';
import Chatbot from '../components/shared/Chatbot';
import { getMediaUrl } from '../utils/constants';
import {
  LayoutDashboard, FileText, Plus, History, LogOut,
  Menu, X, Sun, Moon, User, ChevronDown, Settings, Map as MapIcon, UserCircle
} from 'lucide-react';

const CitizenSidebar = ({ open, onClose }) => {
  const { user } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const links = [
    { to: '/citizen/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
    { to: '/citizen/complaints/new', icon: <Plus size={18} />, label: 'Report Issue' },
    { to: '/citizen/complaints', icon: <History size={18} />, label: 'My Complaints' },
    { to: '/gis-map', icon: <MapIcon size={18} />, label: 'GIS Live Map' },
    { to: '/profile', icon: <UserCircle size={18} />, label: 'My Profile' },
  ];

  return (
    <>
      {/* Overlay */}
      {open && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={onClose} />}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-slate-200 dark:border-gray-800 transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200 dark:border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-civic-600 rounded-xl flex items-center justify-center text-white font-bold text-sm">SC</div>
            <span className="font-display font-bold text-slate-900 dark:text-white text-lg">SmartCivic</span>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800"><X size={16} /></button>
        </div>

        {/* User */}
        <div className="px-4 py-4 border-b border-slate-100 dark:border-gray-800">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-gray-800">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden shadow-sm">
              {user?.avatar ? (
                <img src={getMediaUrl(user.avatar)} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                user?.name?.[0]?.toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role?.replace('_', ' ')}</p>
              <button 
                onClick={() => { navigate('/profile'); onClose(); }}
                className="mt-1 text-[10px] text-primary-600 hover:text-primary-700 font-semibold px-2 py-0.5 bg-primary-50 hover:bg-primary-100 rounded-md transition-colors"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {links.map(link => (
            <NavLink key={link.to} to={link.to} onClick={onClose}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              {link.icon} {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-3 py-4 border-t border-slate-200 dark:border-gray-800">
          <button
            onClick={() => { dispatch(logout()); navigate('/login'); }}
            className="sidebar-link w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

const AdminSidebar = ({ open, onClose, role }) => {
  const { user } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const linksMap = {
    dept_admin: [
      { to: '/dept/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
      { to: '/dept/complaints', icon: <FileText size={18} />, label: 'Complaints' },
      { to: '/dept/officers', icon: <User size={18} />, label: 'Officers' },
      { to: '/gis-map', icon: <MapIcon size={18} />, label: 'GIS Live Map' },
      { to: '/profile', icon: <UserCircle size={18} />, label: 'My Profile' },
    ],
    officer: [
      { to: '/officer/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
      { to: '/officer/complaints', icon: <FileText size={18} />, label: 'My Assignments' },
      { to: '/gis-map', icon: <MapIcon size={18} />, label: 'GIS Live Map' },
      { to: '/profile', icon: <UserCircle size={18} />, label: 'My Profile' },
    ],
    super_admin: [
      { to: '/admin/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
      { to: '/admin/complaints', icon: <FileText size={18} />, label: 'All Complaints' },
      { to: '/admin/departments', icon: <Settings size={18} />, label: 'Departments' },
      { to: '/admin/users', icon: <User size={18} />, label: 'Users' },
      { to: '/admin/analytics', icon: <History size={18} />, label: 'Analytics' },
      { to: '/gis-map', icon: <MapIcon size={18} />, label: 'GIS Live Map' },
      { to: '/profile', icon: <UserCircle size={18} />, label: 'My Profile' },
    ],
  };

  const links = linksMap[role] || [];
  const roleLabel = { dept_admin: 'Dept Admin', officer: 'Officer', super_admin: 'Super Admin' }[role] || role;
  const roleColor = { dept_admin: 'from-orange-400 to-orange-600', officer: 'from-purple-400 to-purple-600', super_admin: 'from-red-400 to-red-600' }[role] || 'from-primary-400 to-primary-600';

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={onClose} />}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-slate-200 dark:border-gray-800 transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200 dark:border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-civic-600 rounded-xl flex items-center justify-center text-white font-bold text-sm">SC</div>
            <span className="font-display font-bold text-slate-900 dark:text-white text-lg">SmartCivic</span>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-gray-800"><X size={16} /></button>
        </div>

        <div className="px-4 py-4 border-b border-slate-100 dark:border-gray-800">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-gray-800">
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${roleColor} flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden shadow-sm`}>
              {user?.avatar ? (
                <img src={getMediaUrl(user.avatar)} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                user?.name?.[0]?.toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{roleLabel}</p>
              <button 
                onClick={() => { navigate('/profile'); onClose(); }}
                className="mt-1 text-[10px] text-primary-600 hover:text-primary-700 font-semibold px-2 py-0.5 bg-primary-50 hover:bg-primary-100 rounded-md transition-colors"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {links.map(link => (
            <NavLink key={link.to} to={link.to} onClick={onClose}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              {link.icon} {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-slate-200 dark:border-gray-800">
          <button
            onClick={() => { dispatch(logout()); navigate('/login'); }}
            className="sidebar-link w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

const Topbar = ({ onMenuClick, title }) => {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const toggleDark = () => {
    document.documentElement.classList.toggle('dark');
    setDark(d => !d);
  };

  return (
    <header className="h-16 flex items-center justify-between px-4 lg:px-6 bg-white dark:bg-gray-900 border-b border-slate-200 dark:border-gray-800 flex-shrink-0">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors">
          <Menu size={20} className="text-slate-600 dark:text-slate-400" />
        </button>
        {title && <h1 className="font-display font-semibold text-slate-800 dark:text-white text-lg hidden sm:block">{title}</h1>}
      </div>
      <div className="flex items-center gap-2">
        <button onClick={toggleDark} className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors">
          {dark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-slate-600 dark:text-slate-400" />}
        </button>
        <NotificationBell />
      </div>
    </header>
  );
};

export const CitizenLayout = ({ children, title }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-gray-950 overflow-hidden">
      <CitizenSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
      <Chatbot />
    </div>
  );
};

export const RoleLayout = ({ children, title, role }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="flex h-screen bg-slate-50 dark:bg-gray-950 overflow-hidden">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} role={role} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
      <Chatbot />
    </div>
  );
};

export const AppLayout = ({ children, title, role }) => {
  if (role === 'citizen' || !role) {
    return <CitizenLayout title={title}>{children}</CitizenLayout>;
  }
  return <RoleLayout title={title} role={role}>{children}</RoleLayout>;
};
