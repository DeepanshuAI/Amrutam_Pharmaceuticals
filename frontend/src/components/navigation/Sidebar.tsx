import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { 
  LayoutDashboard, 
  User, 
  ShieldAlert, 
  LogOut,
  Calendar,
  FileText,
  Users,
  Stethoscope,
  Clock
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const { user, logout } = useAuth();

  const links = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['PATIENT', 'DOCTOR', 'ADMIN'],
    },
    {
      to: '/profile',
      label: 'My Profile',
      icon: User,
      roles: ['PATIENT', 'DOCTOR', 'ADMIN'],
    },
    // Doctor Directory Search (all roles)
    {
      to: '/doctors',
      label: 'Find Doctors',
      icon: Stethoscope,
      roles: ['PATIENT', 'DOCTOR', 'ADMIN'],
    },
    // Doctor Console (Doctor only)
    {
      to: '/doctor/dashboard',
      label: 'Doctor Console',
      icon: Stethoscope,
      roles: ['DOCTOR'],
    },
    {
      to: '/doctor/availability',
      label: 'Manage Slots',
      icon: Clock,
      roles: ['DOCTOR'],
    },
    // Role-based Appointments
    {
      to: user?.role === 'ADMIN' ? '/admin/appointments' : (user?.role === 'DOCTOR' ? '/doctor/appointments' : '/appointments'),
      label: 'Appointments',
      icon: Calendar,
      roles: ['PATIENT', 'DOCTOR', 'ADMIN'],
    },
    {
      to: '/prescriptions',
      label: 'Prescriptions',
      icon: FileText,
      roles: ['PATIENT', 'DOCTOR'],
    },
    // Admin specific links
    {
      to: '/admin/analytics',
      label: 'Clinic Analytics',
      icon: LayoutDashboard,
      roles: ['ADMIN'],
    },
    {
      to: '/users',
      label: 'User Manager',
      icon: Users,
      roles: ['ADMIN'],
    },
    {
      to: '/audit-logs',
      label: 'Security Logs',
      icon: ShieldAlert,
      roles: ['ADMIN'],
    },
  ];

  const filteredLinks = links.filter(
    (link) => user && link.roles.includes(user.role)
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-slate-900/55 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-slate-900 text-slate-300 border-r border-slate-800 transition-transform duration-300 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center space-x-2.5">
            <span className="h-9 w-9 flex items-center justify-center rounded-lg bg-brand-500 text-white shadow-sm">
              <svg className="h-5.5 w-5.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 9.172V5L8 4z" />
              </svg>
            </span>
            <span className="text-lg font-bold text-white tracking-tight">Amrutam</span>
          </div>
          <button
            type="button"
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setIsOpen(false)}
          >
            <span className="sr-only">Close sidebar</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto">
          {filteredLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-150 ${
                    isActive
                      ? 'bg-slate-800 text-brand-400 font-semibold'
                      : 'hover:bg-slate-800/60 hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User logout footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <button
            onClick={() => logout()}
            className="flex w-full items-center space-x-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-rose-950/30 hover:text-rose-400 transition-colors duration-150"
          >
            <LogOut className="h-5 w-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
