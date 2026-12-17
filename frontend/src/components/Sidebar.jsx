import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import {
  LayoutDashboard,
  Calendar,
  Users,
  FileText,
  CreditCard,
  Settings,
  HelpCircle,
  MessageSquare,
  Sparkles,
  LogOut,
  ShieldCheck,
  FileCheck2,
  UserCog,
  Stethoscope,
  User,
  Bot,
} from 'lucide-react';

const Sidebar = ({
  activeRole = 'patient',
  navItems: customNavItems = null,
  activeNav = null,
  onSelectNav = null,
  profileName: propProfileName = null,
  profileSubtext: propProfileSubtext = null,
  profilePhotoUrl = null,
  onProfileClick = null,
  onPromoAction = null,
  onSignOut = null,
}) => {
  const { user, logout } = useAuth();
  const { t, getBilingual } = useLanguage();
  const navigate = useNavigate();

  const patientNav = [
    { id: 'Dashboard', to: '/patient/dashboard', label: getBilingual('dashboard'), icon: LayoutDashboard },
    { id: 'Appointments', to: '/patient/appointments', label: getBilingual('appointments'), icon: Calendar },
    { id: 'Find Doctor', to: '/patient/find-doctors', label: getBilingual('findDoctor'), icon: Stethoscope },
    { id: 'My Prescriptions', to: '/patient/prescriptions', label: getBilingual('myPrescriptions'), icon: FileText },
    { id: 'Health Records', to: '/patient/records', label: getBilingual('healthRecords'), icon: FileCheck2 },
    { id: 'Profile', to: '/patient/dashboard', state: { section: 'Profile' }, label: getBilingual('myProfile'), icon: User },
  ];

  const doctorNav = [
    { id: 'Dashboard', to: '/doctor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'Appointments', to: '/doctor/dashboard', label: 'Patient Queue & Visits', icon: Calendar },
    { id: 'Patients', to: '/doctor/dashboard', label: 'Patient Roster', icon: Users },
    { id: 'Patient Medical Reports', to: '/doctor/dashboard', label: 'Charts & Insurance', icon: FileCheck2 },
    { id: 'Messages', to: '/doctor/dashboard', label: 'Care Messages', icon: MessageSquare, badge: 5 },
    { id: 'Availability', to: '/doctor/dashboard', label: 'Availability', icon: Calendar },
    { id: 'Billing', to: '/doctor/dashboard', label: 'Billing & Payouts', icon: CreditCard },
    { id: 'Doctor Profile', to: '/doctor/profile', label: 'Provider Profile', icon: User },
    { id: 'Settings', to: '/doctor/dashboard', label: 'Settings', icon: Settings },
  ];

  const adminNav = [
    { id: 'Dashboard', to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'Doctors', to: '/admin/dashboard', label: 'Provider Credentials', icon: Stethoscope },
    { id: 'US Insurance Verification', to: '/admin/dashboard', label: 'Insurance Verification', icon: CreditCard },
    { id: 'Patients', to: '/admin/dashboard', label: 'Patients', icon: Users },
    { id: 'Appointments', to: '/admin/dashboard', label: 'Appointments', icon: Calendar },
    { id: 'Payments & Refunds', to: '/admin/dashboard', label: 'Billing & Refunds', icon: CreditCard },
    { id: 'Complaints & Support', to: '/admin/dashboard', label: 'Support Tickets', icon: MessageSquare },
    { id: 'Audit Logs', to: '/admin/dashboard', label: 'HIPAA Audit Logs', icon: FileCheck2 },
    { id: 'User Management', to: '/admin/dashboard', label: 'User Access', icon: UserCog },
    { id: 'Settings', to: '/admin/dashboard', label: 'Settings', icon: Settings },
  ];

  const currentNav = customNavItems || (activeRole === 'admin' ? adminNav : activeRole === 'doctor' ? doctorNav : patientNav);

  const defaultName =
    activeRole === 'admin'
      ? 'Sarah Chen, MHA'
      : activeRole === 'doctor'
        ? 'Dr. Sarah Jenkins, MD'
        : 'Alex Rivera';

  const resolvedName = propProfileName || user?.fullName || defaultName;
  const initials =
    resolvedName
      .replace(/^Dr\.\s+/i, '')
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'TM';

  const defaultSubtext =
    activeRole === 'admin'
      ? 'HIPAA Compliance Officer'
      : activeRole === 'doctor'
        ? 'NPI & State Board Verified'
        : `ID: ${user?.id ? `PAT-${String(user.id).substring(0, 6).toUpperCase()}` : 'PAT-US1042'}`;

  const resolvedSubtext = propProfileSubtext || defaultSubtext;

  const handleSignOutClick = () => {
    if (onSignOut) {
      onSignOut();
    } else {
      logout();
      navigate('/login', { replace: true });
    }
  };

  return (
    <aside className="w-64 bg-gradient-to-b from-[#0B4F6C] to-[#083D54] text-teal-50 flex flex-col justify-between h-full overflow-hidden p-4 shadow-xl select-none flex-shrink-0 border-r border-white/10">
      {/* Top Profile Tag & Navigation Links */}
      <div className="space-y-5 min-h-0 flex flex-col flex-1 overflow-hidden">
        {/* User Profile Card */}
        <div
          onClick={onProfileClick}
          className={`bg-white/10 rounded-2xl p-3 flex items-center space-x-3 border border-white/15 flex-shrink-0 ${
            onProfileClick ? 'cursor-pointer hover:bg-white/15 transition-colors' : ''
          }`}
          title={onProfileClick ? t('viewProfileTooltip') : undefined}
        >
          <div className="w-10 h-10 rounded-xl bg-[#0F766E] border border-white/20 flex items-center justify-center font-bold text-white text-sm shadow-md overflow-hidden flex-shrink-0">
            {profilePhotoUrl ? (
              <img src={profilePhotoUrl} alt={resolvedName} className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="overflow-hidden min-w-0">
            <h4 className="text-xs font-bold text-white truncate">{resolvedName}</h4>
            <p className="text-[10px] text-teal-200/90 font-medium truncate tabular-nums">{resolvedSubtext}</p>
          </div>
        </div>

        {/* Menu Title */}
        <div className="px-2 flex-shrink-0">
          <p className="text-[10px] uppercase font-bold text-teal-200/75 tracking-wider">
            {activeRole === 'patient' ? t('navigationMenu') : 'Clinical Navigation'}
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 overflow-y-auto pr-1 flex-1">
          {currentNav.map((item, idx) => {
            const Icon = item.icon;
            const itemId = item.id || item.label;

            if (onSelectNav) {
              const isActive = activeNav === itemId;
              return (
                <button
                  key={itemId || idx}
                  type="button"
                  onClick={() => onSelectNav(itemId)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-md font-bold ring-1 ring-white/20'
                      : 'text-teal-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center space-x-3 min-w-0">
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none tabular-nums ${
                        isActive ? 'bg-white text-[#0B4F6C]' : 'bg-[#D97706] text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            }

            return (
              <NavLink
                key={idx}
                to={item.to}
                state={item.state}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-md font-bold ring-1 ring-white/20'
                      : 'text-teal-100/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center space-x-3 min-w-0">
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#D97706] text-white text-[10px] font-bold leading-none tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Promo & Sign Out */}
      <div className="space-y-3 pt-4 border-t border-white/15 flex-shrink-0">
        {activeRole === 'patient' && (
          <div className="bg-white/10 rounded-2xl p-3.5 border border-white/15 shadow-md">
            <div className="flex items-center space-x-2 text-white">
              <Bot className="w-4 h-4 text-amber-300 flex-shrink-0" />
              <span className="text-xs font-bold">{t('aiAssistantTitle')}</span>
            </div>
            <p className="text-[11px] text-teal-100/85 mt-1">{t('aiAssistantCardDesc')}</p>
            <button
              type="button"
              onClick={() => (onPromoAction ? onPromoAction() : navigate('/patient/find-doctors'))}
              className="mt-2.5 w-full py-1.5 bg-white text-[#0B4F6C] rounded-xl text-xs font-bold hover:bg-teal-50 transition-all shadow-sm"
            >
              {onPromoAction ? t('openAiChat') : 'Find US Providers'}
            </button>
          </div>
        )}

        {activeRole === 'doctor' && (
          <div className="bg-white/10 rounded-2xl p-3.5 border border-white/15 shadow-md">
            <div className="flex items-center space-x-2 text-white">
              <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0" />
              <span className="text-xs font-bold">HIPAA Tele-Clinic</span>
            </div>
            <p className="text-[11px] text-teal-100/85 mt-1">
              Pre-visit AI intake briefs &amp; instant US eRx prescribing
            </p>
            <button
              type="button"
              onClick={() => (onPromoAction ? onPromoAction() : navigate('/doctor/dashboard'))}
              className="mt-2.5 w-full py-1.5 bg-white text-[#0B4F6C] rounded-xl text-xs font-bold hover:bg-teal-50 transition-all shadow-sm"
            >
              Review Patient Charts
            </button>
          </div>
        )}

        {activeRole === 'admin' && (
          <div className="bg-white/10 rounded-2xl p-3.5 border border-white/15 shadow-md">
            <div className="flex items-center space-x-2 text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-300 flex-shrink-0" />
              <span className="text-xs font-bold">HIPAA &amp; HITECH Active</span>
            </div>
            <p className="text-[11px] text-teal-100/85 mt-1">
              Audit logging &amp; NPI credentialing monitored 24/7
            </p>
            <button
              type="button"
              onClick={() => (onPromoAction ? onPromoAction() : navigate('/admin/dashboard'))}
              className="mt-2.5 w-full py-1.5 bg-white text-[#0B4F6C] rounded-xl text-xs font-bold hover:bg-teal-50 transition-all shadow-sm"
            >
              View HIPAA Audit Trail
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleSignOutClick}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl bg-black/20 hover:bg-red-900/60 text-teal-100 hover:text-red-100 text-xs font-bold transition-all border border-white/10"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{activeRole === 'patient' ? t('signOut') : 'Sign Out'}</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
