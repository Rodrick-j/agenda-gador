import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, FileText, Users, Bot, Settings,
  Building2
} from 'lucide-react';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard', id: 'nav-dashboard' },
  { path: '/calendario', icon: CalendarDays, label: 'Calendario', id: 'nav-calendar' },
  { path: '/documentos', icon: FileText, label: 'Documentos', id: 'nav-documents' },
  { path: '/contactos', icon: Users, label: 'Contactos', id: 'nav-contacts' },
  { path: '/asistente', icon: Bot, label: 'Asistente IA', id: 'nav-assistant' },
];

const Sidebar: React.FC = () => {
  const location = useLocation();

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Building2 size={20} color="white" />
        </div>
        <div className="sidebar-logo-text">
          <h1>SIGOB</h1>
          <p>Secretaría Superior</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <span className="nav-section-label">Navegación Principal</span>

        {navItems.map(({ path, icon: Icon, label, id }) => {
          const isActive = path === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(path);

          return (
            <NavLink
              key={path}
              to={path}
              id={id}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} className="nav-item-icon" />
              {label}
            </NavLink>
          );
        })}

        <span className="nav-section-label" style={{ marginTop: '12px' }}>Sistema</span>
        <NavLink
          to="/configuracion"
          id="nav-settings"
          className={`nav-item ${location.pathname === '/configuracion' ? 'active' : ''}`}
        >
          <Settings size={18} className="nav-item-icon" />
          Configuración
        </NavLink>
      </nav>

      {/* User Card */}
      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">S</div>
          <div className="user-info">
            <h4>Secretaria Superior</h4>
            <p>Gobernación del Estado</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
