import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { Search, Activity, ShieldCheck } from 'lucide-react';
import NotificationBell from './NotificationBell';
import LanguageSelector from './LanguageSelector';

const TopHeader = ({
  portalTitle = 'TeleMedCare',
  subtitle = 'HIPAA Compliant • US Telehealth',
  roleLabel = 'Patient',
  notificationRole = 'patient',
  onNotificationNavigate = null,
  onNotificationViewAll = null,
  onBrandClick = null,
  onSearchClick = null,
  searchPlaceholder = 'Search providers, charts, or visits...',
  searchValue = '',
  onSearchChange = null,
  profileName: propProfileName = null,
  profileRoleSubtitle = null,
  profilePhotoUrl = null,
  onProfileClick = null,
  liveBadgeLabel = 'Live',
}) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [localSearch, setLocalSearch] = useState('');

  const resolvedName = propProfileName || user?.fullName || 'User Profile';
  const resolvedRole = profileRoleSubtitle || user?.role || roleLabel;
  const initials =
    resolvedName
      .replace(/^Dr\.\s+/i, '')
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'U';

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between sticky top-0 z-30 shadow-xs flex-shrink-0">
      {/* Brand & Portal Title */}
      <div
        className="flex items-center space-x-3 cursor-pointer"
        onClick={() => (onBrandClick ? onBrandClick() : navigate('/'))}
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B4F6C] to-[#0F766E] flex items-center justify-center text-white shadow-md">
          <Activity className="w-6 h-6 stroke-[2.5]" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xl font-black text-[#0B4F6C] tracking-tight">{portalTitle}</span>
            {roleLabel && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-teal-50 text-[#0F766E] border border-teal-200">
                {roleLabel}
              </span>
            )}
            <span className="hidden lg:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
              <ShieldCheck className="w-3 h-3 text-[#0F766E]" />
              HIPAA
            </span>
          </div>
          {subtitle && <p className="text-[11px] text-slate-500 font-medium hidden sm:block">{subtitle}</p>}
        </div>
      </div>

      {/* Right Controls: Search Bar, Notifications, Language Selector, Profile */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {onSearchChange ? (
          <div className="relative hidden md:block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 pr-4 py-1.5 bg-[#F8FAFC] border border-slate-200 text-slate-800 rounded-xl text-xs w-60 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E] placeholder-slate-400"
            />
          </div>
        ) : (
          <div className="hidden md:flex items-center">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onSearchClick) {
                    onSearchClick(localSearch);
                  }
                }}
                placeholder={searchPlaceholder}
                className="pl-8 pr-3 py-1.5 bg-[#F8FAFC] border border-slate-200 text-slate-800 rounded-xl text-xs w-52 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E] placeholder-slate-400"
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => (onSearchClick ? onSearchClick(localSearch) : navigate('/patient/find-doctors'))}
          aria-label={t('searchDoctorsTooltip')}
          title={t('searchDoctorsTooltip')}
          className="md:hidden p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <Search className="w-5 h-5" />
        </button>

        <NotificationBell
          role={notificationRole}
          onActionNavigate={onNotificationNavigate}
          onViewAll={onNotificationViewAll}
        />

        <LanguageSelector />

        {/* Profile Card */}
        <div
          onClick={onProfileClick}
          className={`flex items-center space-x-2.5 pl-2.5 border-l border-slate-200 ${
            onProfileClick ? 'cursor-pointer hover:opacity-85 transition-opacity' : ''
          }`}
          title={onProfileClick ? t('viewProfileTooltip') : undefined}
        >
          <div className="w-9 h-9 rounded-full bg-teal-50 border-2 border-[#0F766E] flex items-center justify-center text-[#0B4F6C] font-bold text-xs shadow-xs overflow-hidden flex-shrink-0">
            {profilePhotoUrl ? (
              <img src={profilePhotoUrl} alt={resolvedName} className="w-full h-full object-cover" />
            ) : (
              initials[0] || 'U'
            )}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-bold text-slate-800 leading-tight max-w-[140px] truncate">{resolvedName}</p>
            <p className="text-[10px] text-[#0F766E] font-semibold capitalize truncate">{resolvedRole}</p>
          </div>
          <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {liveBadgeLabel}
          </span>
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
