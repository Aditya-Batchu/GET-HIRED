import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Building2,
  FileSpreadsheet,
  GraduationCap,
  Settings,
  ShieldCheck,
} from 'lucide-react';

const ACTIVE_ITEMS = [
  { to: '/admin/companies', label: 'Companies Master', icon: Building2 },
  { to: '/admin/imports', label: 'Company Data Upload', icon: FileSpreadsheet },
  { to: '/admin/offerings', label: 'Job Offerings', icon: Briefcase },
];

const UPCOMING_ITEMS = [
  { label: 'Students', icon: GraduationCap },
  { label: 'Team & Permissions', icon: ShieldCheck },
  { label: 'Analytics', icon: BarChart3 },
  { label: 'Settings', icon: Settings },
];

export function Sidebar({ open, onClose }) {
  return (
    <>
      <div className={`sidebar-backdrop ${open ? 'open' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo">TP</div>
          <div>
            <div className="sidebar-brand-title">Job Tracker</div>
            <div className="sidebar-brand-subtitle">RGUKT Srikakulam T&amp;P</div>
          </div>
        </div>

        <div className="sidebar-section-label">Phase 1 — Active</div>
        <nav className="sidebar-nav">
          {ACTIVE_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}

          <div className="sidebar-section-label" style={{ paddingLeft: 8 }}>
            Coming Next
          </div>

          {UPCOMING_ITEMS.map(({ label, icon: Icon }) => (
            <div key={label} className="nav-item disabled" title="Planned for upcoming phases">
              <Icon size={17} />
              <span>{label}</span>
              <span className="nav-badge">Soon</span>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          Standalone MERN • Node 22 LTS
          <div style={{ color: '#64748b', marginTop: 2 }}>Collection: rgukt_master_companies</div>
        </div>
      </aside>
    </>
  );
}
