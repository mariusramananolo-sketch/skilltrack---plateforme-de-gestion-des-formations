import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileBarChart2,
  FileText,
  LayoutDashboard,
  LogOut,
  Settings,
  Sliders,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { getInitials } from '@/src/utils/format';

interface NavGroup {
  label: string;
  items: Array<{
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'PILOTAGE',
    items: [
      { to: '/', label: "Vue d'ensemble", icon: LayoutDashboard },
      { to: '/formations', label: 'Formations', icon: BookOpen },
      { to: '/sessions', label: 'Sessions', icon: CalendarDays },
    ],
  },
  {
    label: 'GESTION',
    items: [
      { to: '/participants', label: 'Participants', icon: Users },
      { to: '/formateurs', label: 'Formateurs', icon: UserCheck },
      { to: '/inscriptions', label: 'Inscriptions', icon: ClipboardCheck },
      { to: '/presences', label: 'Présences', icon: CheckSquare },
    ],
  },
  {
    label: 'SUIVI PÉDAGOGIQUE',
    items: [
      { to: '/evaluations', label: 'Évaluations', icon: FileBarChart2 },
      { to: '/competences', label: 'Compétences', icon: Award },
      { to: '/resultats', label: 'Résultats', icon: BarChart3 },
    ],
  },
  {
    label: 'ORGANISATION',
    items: [
      { to: '/calendrier', label: 'Calendrier', icon: Calendar },
      { to: '/documents', label: 'Documents', icon: FileText },
      { to: '/rapports', label: 'Rapports', icon: FileBarChart2 },
    ],
  },
  {
    label: 'CONFIGURATION',
    items: [{ to: '/parametres', label: 'Paramètres', icon: Settings }],
  },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenProfileModal: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenProfileModal,
}) => {
  const { db, setSimulatedSignedOut } = useSkillTrack();
  const navigate = useNavigate();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [db.userProfile.avatarUrl]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const renderSidebarInner = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-[#292943] border-r border-[#1A1A2E]/10 dark:border-white/10 select-none">
        {/* Brand Header */}
        <div
          className={`flex items-center justify-between h-14 px-3.5 border-b border-[#1A1A2E]/10 dark:border-white/10 shrink-0`}
        >
          <NavLink
            to="/"
            onClick={isMobile ? onCloseMobile : undefined}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-8 h-8 rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 text-white dark:text-[#19192D]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                <path d="M9 10l2 2 4-4" />
              </svg>
            </div>
            {!isCompact && (
              <div className="min-w-0 leading-tight">
                <div className="text-[15px] font-bold tracking-tight text-[#1A1A2E] dark:text-[#F0F0FA] truncate">
                  SkillTrack
                </div>
                <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] truncate">
                  Gestion des formations
                </div>
              </div>
            )}
          </NavLink>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fermer le menu"
              className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#F0F0FA] dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Déplier la barre latérale' : 'Réduire la barre latérale'}
              aria-label={collapsed ? 'Déplier la barre latérale' : 'Réduire la barre latérale'}
              className="hidden lg:inline-flex p-1 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#F0F0FA] dark:hover:bg-white/10 hover:text-[#1A1A2E] dark:hover:text-white transition-colors"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Navigation principale"
          className="flex-1 overflow-y-auto px-2 py-2.5 space-y-3.5"
        >
          {NAV_GROUPS.map((group, groupIndex) => (
            <div
              key={group.label}
              className={
                groupIndex > 0
                  ? 'pt-2.5 border-t border-[#1A1A2E]/8 dark:border-white/8'
                  : ''
              }
            >
              {!isCompact && (
                <div className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wider text-[#5A5B75] dark:text-[#A9ABC4]">
                  {group.label}
                </div>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        onClick={isMobile ? onCloseMobile : undefined}
                        title={isCompact ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center ${
                            isCompact ? 'justify-center px-2' : 'gap-2.5 px-2.5'
                          } py-2 rounded-[6px] text-sm font-medium border transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-[#E7E7FA] dark:bg-[#8989FF]/18 text-[#5B5BD6] dark:text-[#8989FF] border-[#5B5BD6]/20 dark:border-[#8989FF]/25 font-semibold'
                              : 'border-transparent text-[#3D3E56] dark:text-[#C5C7DC] hover:bg-[#F0F0FA] dark:hover:bg-white/8 hover:text-[#1A1A2E] dark:hover:text-white'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Compact User Profile Zone at Bottom */}
        <div
          ref={menuRef}
          className="relative p-2.5 border-t border-[#1A1A2E]/10 dark:border-white/10 shrink-0"
        >
          {profileMenuOpen && (
            <div
              className={`absolute bottom-full mb-1.5 ${
                isCompact ? 'left-2 w-52' : 'left-2.5 right-2.5'
              } bg-white dark:bg-[#22223A] border border-[#1A1A2E]/15 dark:border-white/15 rounded-[6px] shadow-lg py-1 z-40`}
            >
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onOpenProfileModal();
                  if (isMobile) onCloseMobile();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10 text-left"
              >
                <User className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4]" />
                <span>Mon profil</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/parametres?tab=preferences');
                  if (isMobile) onCloseMobile();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10 text-left"
              >
                <Sliders className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4]" />
                <span>Préférences</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate('/parametres');
                  if (isMobile) onCloseMobile();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10 text-left"
              >
                <Settings className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4]" />
                <span>Paramètres</span>
              </button>
              <div className="my-1 border-t border-[#1A1A2E]/10 dark:border-white/10" />
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setSimulatedSignedOut(true);
                  if (isMobile) onCloseMobile();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#B85E65] dark:text-[#DF8990] hover:bg-[#B85E65]/10 text-left"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Déconnexion simulée</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            aria-expanded={profileMenuOpen}
            className={`w-full flex items-center ${
              isCompact ? 'justify-center p-1.5' : 'gap-2.5 px-2 py-1.5'
            } rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A] border border-[#1A1A2E]/8 dark:border-white/10 hover:border-[#5B5BD6]/35 dark:hover:border-[#8989FF]/35 transition-colors text-left`}
          >
            {!avatarError && db.userProfile.avatarUrl ? (
              <img
                src={db.userProfile.avatarUrl}
                alt={db.userProfile.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-9 h-9 rounded-[6px] object-cover shrink-0 border border-[#5B5BD6]/25 dark:border-[#8989FF]/30"
              />
            ) : (
              <div className="w-9 h-9 rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] text-xs font-semibold flex items-center justify-center shrink-0">
                {getInitials(db.userProfile.fullName)}
              </div>
            )}

            {!isCompact && (
              <>
                <div className="flex-1 min-w-0 leading-tight">
                  <div className="text-[13px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] truncate">
                    {db.userProfile.fullName}
                  </div>
                  <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] truncate">
                    {db.userProfile.role}
                  </div>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4] shrink-0 transition-transform ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop & Tablet Sidebar */}
      <aside
        className={`hidden md:block shrink-0 h-full transition-all duration-150 ${
          collapsed ? 'w-[66px]' : 'w-[236px]'
        }`}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#19192D]/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[85vw] h-full z-10">
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}
    </>
  );
};
