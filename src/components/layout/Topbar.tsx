import React from 'react';
import { Menu, Search, ChevronDown, LogOut, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import { cn } from '../../lib/utils';
import NotificationBell from '../ui/NotificationBell';
import { OrderAlerts } from './OrderAlerts';

const roleLabels: Record<string, string> = {
  super_admin: 'Super Admin',
  ops_manager: 'Ops Manager',
  catalog_mgr: 'Catalog Manager',
  marketing: 'Marketing',
  support: 'Support',
  finance: 'Finance',
};

interface TopbarProps {
  onToggleSidebar: () => void;
}

export function Topbar({ onToggleSidebar }: TopbarProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [mobileSearch, setMobileSearch] = React.useState(false);

  return (
    <header className="relative h-14 flex items-center gap-2 sm:gap-4 px-3 sm:px-4 bg-white border-b border-slate-100 shrink-0">
      <button
        onClick={onToggleSidebar}
        aria-label="Toggle menu"
        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
      >
        <Menu size={18} />
      </button>

      {/* Search — inline on sm+, behind an icon on mobile */}
      <button
        onClick={() => setMobileSearch(v => !v)}
        aria-label="Search"
        className="sm:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
      >
        <Search size={18} />
      </button>
      <div className={`${mobileSearch ? 'absolute left-0 right-0 top-14 z-30 px-3 py-2 bg-white border-b border-slate-100 shadow-sm' : 'hidden'} sm:relative sm:block sm:flex-1 sm:max-w-sm sm:p-0 sm:border-0 sm:shadow-none sm:bg-transparent`}>
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          placeholder="Search orders, products..."
          className="w-full h-8 pl-9 pr-3 text-sm bg-slate-50 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EA580C] focus:border-transparent placeholder:text-slate-400"
        />
      </div>

      <div className="flex items-center gap-1 sm:gap-2 ml-auto">
        {/* New-order sound + pop-up cards */}
        <OrderAlerts />

        {/* Notifications */}
        <NotificationBell />

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(v => !v)}
            className="flex items-center gap-2 sm:gap-2.5 pl-1.5 sm:pl-2 pr-2 sm:pr-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#EA580C] to-[#0F766E] flex items-center justify-center text-white text-xs font-bold">
              {user?.name?.[0] ?? 'A'}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-sm font-semibold text-slate-800 leading-none">{user?.name ?? 'Admin'}</div>
              <div className="text-[10px] text-slate-400 leading-none mt-0.5">
                {roleLabels[user?.role ?? ''] ?? user?.role}
              </div>
            </div>
            <ChevronDown size={14} className="text-slate-400 hidden sm:block" />
          </button>

          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-56 max-w-[calc(100vw-1.5rem)] bg-white rounded-xl border border-slate-100 shadow-lg z-20 py-1 overflow-hidden">
                <div className="px-3 py-2 border-b border-slate-50">
                  <div className="text-sm font-semibold text-slate-800 truncate">{user?.name}</div>
                  <div className="text-[11px] text-slate-400 md:hidden">{roleLabels[user?.role ?? ''] ?? user?.role}</div>
                  <div className="text-xs text-slate-400 truncate">{user?.email}</div>
                </div>
                <button
                  onClick={() => { setDropdownOpen(false); navigate('/profile'); }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
                >
                  <User size={14} /> Profile
                </button>
                <button
                  onClick={logout}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
