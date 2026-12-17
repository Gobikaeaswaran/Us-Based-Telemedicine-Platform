import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, LogOut, ShieldCheck } from 'lucide-react';

export default function AppShell({ roleLabel, navItems = [], userName, onLogout, children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen flex bg-[#F4F7FA] text-slate-900">
      {/* Dark Navy Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col bg-[#041329] text-slate-300 border-r border-white/10">
        <div className="h-[74px] flex items-center gap-2.5 px-6 border-b border-white/10">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D5CE5] text-white">
            <Activity className="h-5 w-5" />
          </span>
          <div>
            <span className="text-lg font-black text-white block leading-none">
              TeleMed<span className="text-blue-400">Care</span>
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
              {roleLabel}
            </span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5">
          {navItems.map(({ label, to, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-[#1D5CE5] text-white shadow-sm'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {Icon && <Icon className="h-4 w-4" />}
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-400 hover:bg-white/5 hover:text-white transition"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[74px] bg-white border-b border-slate-200/90 px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-[#1D5CE5] bg-blue-50 border border-blue-100 px-3 py-1 rounded-full">
            <ShieldCheck className="h-3.5 w-3.5" />
            HIPAA &amp; HL7 FHIR R4 Active Session
          </div>
          {userName && (
            <span className="text-sm font-bold text-slate-700">{userName}</span>
          )}
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}