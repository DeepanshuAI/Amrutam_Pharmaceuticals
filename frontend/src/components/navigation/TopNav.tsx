import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { Avatar } from '../ui/Avatar.js';
import { Badge } from '../ui/Badge.js';
import { LogOut, User, Menu, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';

interface TopNavProps {
  setSidebarOpen: (open: boolean) => void;
}

export const TopNav: React.FC<TopNavProps> = ({ setSidebarOpen }) => {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const getRoleVariant = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'danger';
      case 'DOCTOR':
        return 'info';
      default:
        return 'success';
    }
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 w-full flex-shrink-0 bg-white border-b border-slate-200 shadow-sm px-4 sm:px-6">
      {/* Sidebar Mobile Toggle Button */}
      <button
        type="button"
        className="text-slate-500 focus:outline-none lg:hidden mr-4"
        onClick={() => setSidebarOpen(true)}
      >
        <span className="sr-only">Open sidebar</span>
        <Menu className="h-6 w-6" />
      </button>

      {/* Title */}
      <div className="flex flex-1 items-center">
        <h1 className="text-lg font-semibold text-slate-800 hidden sm:block">
          Portal Panel
        </h1>
      </div>

      {/* Right nav options */}
      <div className="flex items-center space-x-4">
        {/* Notifications placeholder */}
        <button
          type="button"
          className="rounded-full p-1.5 text-slate-400 hover:text-slate-500 hover:bg-slate-50 transition-colors focus:outline-none"
        >
          <span className="sr-only">View notifications</span>
          <Bell className="h-5 w-5" />
        </button>

        <div className="h-6 w-px bg-slate-200" />

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            className="flex items-center space-x-3 focus:outline-none"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            <Avatar
              src={user?.profile?.profileImage}
              firstName={user?.profile?.firstName}
              lastName={user?.profile?.lastName}
              size="sm"
            />
            <div className="text-left hidden md:block">
              <p className="text-xs font-semibold text-slate-800">
                {user?.profile?.firstName} {user?.profile?.lastName}
              </p>
              <div className="mt-0.5">
                <Badge variant={getRoleVariant(user?.role)}>{user?.role}</Badge>
              </div>
            </div>
          </button>

          {/* Dropdown menu */}
          {dropdownOpen && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setDropdownOpen(false)}
              />

              <div className="absolute right-0 mt-2.5 w-48 rounded-md bg-white py-1 shadow-lg ring-1 ring-black/5 focus:outline-none z-20">
                <Link
                  to="/profile"
                  className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  onClick={() => setDropdownOpen(false)}
                >
                  <User className="h-4 w-4 text-slate-400" />
                  <span>My Profile</span>
                </Link>
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center space-x-2 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
