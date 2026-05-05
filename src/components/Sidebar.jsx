import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard, QrCode, Users, BookOpen, LogOut,
  ScanLine, ShieldCheck, BarChart3, BookMarked, Sun, Moon
} from 'lucide-react';

const navByRole = {
  teacher: [
    { icon: LayoutDashboard, label: 'Dashboard',   path: '/teacher',      tab: 'dashboard' },
    { icon: BookOpen,        label: 'My Classes',   path: '/teacher',      tab: 'classes'   },
    { icon: QrCode,          label: 'Live Session', path: '/teacher',      tab: 'session'   },
    { icon: BarChart3,       label: 'Reports',      path: '/teacher',      tab: 'reports'   },
    { icon: BarChart3,       label: 'Analytics',    path: '/analytics',    tab: null        },
  ],
  student: [
    { icon: LayoutDashboard, label: 'Dashboard',    path: '/student',         tab: 'dashboard' },
    { icon: ScanLine,        label: 'Scan QR',      path: '/student/scan',    tab: null        },
    { icon: BarChart3,       label: 'My Attendance',path: '/student',         tab: 'history'   },
    { icon: BookMarked,      label: 'Join Class',   path: '/student/enroll',  tab: null        },
  ],
  admin: [
    { icon: LayoutDashboard, label: 'Dashboard',   path: '/admin',        tab: 'dashboard'  },
    { icon: Users,           label: 'Users',        path: '/admin',        tab: 'users'      },
    { icon: BookOpen,        label: 'Classes',      path: '/admin',        tab: 'classes'    },
    { icon: ShieldCheck,     label: 'Suspicious',   path: '/admin',        tab: 'suspicious' },
    { icon: BarChart3,       label: 'Analytics',    path: '/analytics',    tab: null         },
  ]
};

const roleColors = { teacher:'#6366f1', student:'#16a34a', admin:'#d97706' };
const roleBg     = { teacher:'#eef2ff',  student:'#dcfce7', admin:'#fef3c7' };

export default function Sidebar({ activeTab, onTabChange }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate         = useNavigate();
  const location         = useLocation();

  if (!user) return null;
  const items = navByRole[user.role] || [];
  const color  = roleColors[user.role] || '#6366f1';
  const bg     = roleBg[user.role]    || '#eef2ff';
  const initials = user.name?.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase();

  const handleNav = (item) => {
    if (item.tab && onTabChange) onTabChange(item.tab);
    navigate(item.path);
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div style={{ width:32, height:32, background:'var(--primary)', borderRadius:9, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, boxShadow:'0 2px 8px rgba(99,102,241,0.3)' }}>
          <QrCode size={17} color="#fff"/>
        </div>
        <span style={{ letterSpacing:'-0.03em' }}>AttendX</span>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div style={{ fontSize:'0.68rem', fontWeight:700, color:'var(--text-light)', textTransform:'uppercase', letterSpacing:'0.08em', padding:'0 12px 8px', marginTop:4 }}>
          Menu
        </div>
        {items.map(item => {
          const Icon = item.icon;
          const isActive = item.tab ? activeTab===item.tab : location.pathname===item.path;
          return (
            <button key={item.label} className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => handleNav(item)}>
              <Icon size={17}/>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User chip + logout */}
      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="user-avatar" style={{ background: bg, color }}>
            {initials}
          </div>
          <div style={{ minWidth:0 }}>
            <div className="user-name" style={{ whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
              {user.name}
            </div>
            <div className="user-role">{user.role}</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm btn-full" onClick={toggle}
          style={{ marginBottom:6 }}>
          {theme === 'light' ? <Moon size={14}/> : <Sun size={14}/>}
          <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
        </button>
        <button className="btn btn-ghost btn-sm btn-full" onClick={logout}
          style={{ color:'var(--danger)', borderColor:'transparent' }}>
          <LogOut size={14}/> <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
