import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { fetchNotifications, markNotifRead, markAllNotifsRead } from '../../redux/slices/notificationSlice';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const NotificationBell = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { notifications, unread } = useSelector(s => s.notifications);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  useEffect(() => {
    const handleClickOutside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotifClick = (notif) => {
    if (!notif.isRead) dispatch(markNotifRead(notif._id));
    if (notif.complaint) navigate(`/complaints/${notif.complaint._id || notif.complaint}`);
    setOpen(false);
  };

  const typeIcons = {
    complaint_submitted: '✅', complaint_assigned_dept: '🏛️', complaint_assigned_officer: '👷',
    complaint_inspection: '🔍', complaint_wip: '🔧', complaint_resolved: '🎉',
    feedback_requested: '⭐', complaint_escalated: '🚨', new_complaint_assigned: '📌',
    complaint_rejected: '❌', vote_added: '👍', complaint_verified: '✅',
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        id="notification-bell-btn"
        className="relative p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-gray-800 transition-colors"
      >
        <Bell className="w-5 h-5 text-slate-600 dark:text-slate-400" />
        {unread > 0 && (
          <span className="notif-dot">{unread > 9 ? '9+' : unread}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-96 card shadow-xl z-50 overflow-hidden animate-slide-up">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-gray-800">
            <div>
              <h3 className="font-semibold text-slate-800 dark:text-white">Notifications</h3>
              {unread > 0 && <p className="text-xs text-slate-500">{unread} unread</p>}
            </div>
            {unread > 0 && (
              <button
                onClick={() => dispatch(markAllNotifsRead())}
                className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium"
              >
                <CheckCheck size={12} /> Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[420px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-12 text-center">
                <Bell className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
                <p className="text-sm text-slate-400">No notifications yet</p>
              </div>
            ) : (
              notifications.slice(0, 20).map((notif) => (
                <button
                  key={notif._id}
                  onClick={() => handleNotifClick(notif)}
                  className={`w-full text-left px-4 py-3.5 border-b border-slate-100 dark:border-gray-800 hover:bg-slate-50 dark:hover:bg-gray-800/50 transition-colors flex gap-3 ${!notif.isRead ? 'bg-primary-50/50 dark:bg-primary-900/10' : ''}`}
                >
                  <span className="text-xl flex-shrink-0 mt-0.5">{typeIcons[notif.type] || '📢'}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium truncate ${!notif.isRead ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                      {notif.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{notif.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                  {!notif.isRead && <div className="w-2 h-2 bg-primary-500 rounded-full mt-2 flex-shrink-0" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
