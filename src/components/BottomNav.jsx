import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, ScanLine, BarChart3, BookMarked, Users, ShieldCheck } from 'lucide-react';

const navByRole = {
  teacher: [
    { icon: LayoutDashboard, label: 'Home',     path: '/teacher', tab: 'dashboard' },
    { icon: LayoutDashboard, label: 'Classes',  path: '/teacher', tab: 'classes'   },
    { icon: BarChart3,       label: 'Session',  path: '/teacher', tab: 'session'   },
    { icon: BarChart3,       label: 'Reports',  path: '/teacher', tab: 'reports'   },
  ],
  student: [
    { icon: LayoutDashboard, label: 'Home',     path: '/student',        tab: 'dashboard' },
    { icon: ScanLine,        label: 'Scan',     path: '/student/scan',   tab: null        },
    { icon: BarChart3,       label: 'History',  path: '/student',        tab: 'history'   },
    { icon: BookMarked,      label: 'Join',     path: '/student/enroll', tab: null        },
  ],
  admin: [
    { icon: LayoutDashboard, label: 'Home',     path: '/admin', tab: 'dashboard'  },
    { icon: Users,           label: 'Users',    path: '/admin', tab: 'users'      },
    { icon: ShieldCheck,     label: 'Flags',    path: '/admin', tab: 'suspicious' },
    { icon: BarChart3,       label: 'Stats',    path: '/admin', tab: 'dashboard'  },
  ]
};

export default function BottomNav({ activeTab, onTabChange }) {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();

  if (!user) return null;
  const items = navByRole[user.role] || [];

  const handleNav = (item) => {
    if (item.tab && onTabChange) onTabChange(item.tab);
    navigate(item.path);
  };

  return (
    <nav className="bottom-nav">
      <div className="bottom-nav-items">
        {items.map(item => {
          const Icon = item.icon;
          const isActive = item.tab ? activeTab === item.tab : location.pathname === item.path;
          return (
            <button key={item.label} className={`bottom-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => handleNav(item)}>
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
