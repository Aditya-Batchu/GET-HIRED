import { ChevronRight, Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES = {
  '/admin/companies': 'Companies Master',
  '/admin/imports': 'Company Data Upload',
  '/admin/offerings': 'Job Offerings',
};

export function Topbar({ onMenuClick }) {
  const { pathname } = useLocation();
  const currentTitle = ROUTE_TITLES[pathname] || 'Admin Console';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="breadcrumb">
          <span>Admin</span>
          <ChevronRight size={14} />
          <strong>{currentTitle}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <span className="workspace-chip">RGUKT-SKLM T&amp;P</span>
        <div className="avatar-pill">
          <div className="avatar-circle">AD</div>
          <span>Admin</span>
        </div>
      </div>
    </header>
  );
}
