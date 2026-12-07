import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronRight,
  Menu,
  Monitor,
  Moon,
  Plus,
  Search,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { useTheme } from '@/src/context/ThemeContext';
import { computeActionAlerts } from '@/src/utils/calculations';
import { getInitials } from '@/src/utils/format';

interface TopbarProps {
  onOpenMobileMenu: () => void;
  onOpenProfileModal: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '': "Vue d'ensemble",
  formations: 'Formations',
  sessions: 'Sessions',
  participants: 'Participants',
  formateurs: 'Formateurs',
  inscriptions: 'Inscriptions',
  presences: 'Présences',
  evaluations: 'Évaluations',
  competences: 'Compétences',
  resultats: 'Résultats',
  calendrier: 'Calendrier',
  documents: 'Documents',
  rapports: 'Rapports',
  parametres: 'Paramètres',
};

export const Topbar: React.FC<TopbarProps> = ({
  onOpenMobileMenu,
  onOpenProfileModal,
}) => {
  const { db } = useSkillTrack();
  const { themeMode, setThemeMode } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [db.userProfile.avatarUrl]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Breadcrumb calculation
  const breadcrumbs = useMemo(() => {
    const segments = location.pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
      return [{ label: "Vue d'ensemble", to: '/' }];
    }
    const items: Array<{ label: string; to: string }> = [
      { label: 'SkillTrack', to: '/' },
    ];
    const section = segments[0];
    items.push({
      label: ROUTE_TITLES[section] ?? section,
      to: `/${section}`,
    });

    if (segments[1]) {
      const id = segments[1];
      let detailLabel = id;
      if (section === 'formations') {
        detailLabel = db.trainings.find((t) => t.id === id)?.title ?? 'Fiche formation';
      } else if (section === 'sessions') {
        detailLabel = db.sessions.find((s) => s.id === id)?.code ?? 'Fiche session';
      } else if (section === 'participants') {
        detailLabel =
          db.participants.find((p) => p.id === id)?.fullName ?? 'Fiche participant';
      } else if (section === 'formateurs') {
        detailLabel =
          db.trainers.find((t) => t.id === id)?.fullName ?? 'Fiche formateur';
      }
      items.push({ label: detailLabel, to: location.pathname });
    }
    return items;
  }, [db.participants, db.sessions, db.trainers, db.trainings, location.pathname]);

  // Global search across Trainings, Sessions, Participants, Trainers
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      type: 'Formation' | 'Session' | 'Participant' | 'Formateur';
      title: string;
      subtitle: string;
      to: string;
    }> = [];

    db.trainings
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.code.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .forEach((t) =>
        results.push({
          id: t.id,
          type: 'Formation',
          title: t.title,
          subtitle: `${t.code} · ${t.category}`,
          to: `/formations/${t.id}`,
        })
      );

    db.sessions
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .forEach((s) =>
        results.push({
          id: s.id,
          type: 'Session',
          title: s.name,
          subtitle: `${s.code} · ${s.location}`,
          to: `/sessions/${s.id}`,
        })
      );

    db.participants
      .filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.organization.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .forEach((p) =>
        results.push({
          id: p.id,
          type: 'Participant',
          title: p.fullName,
          subtitle: `${p.organization} · ${p.location}`,
          to: `/participants/${p.id}`,
        })
      );

    db.trainers
      .filter(
        (t) =>
          t.fullName.toLowerCase().includes(q) ||
          t.specialties.some((sp) => sp.toLowerCase().includes(q))
      )
      .slice(0, 3)
      .forEach((t) =>
        results.push({
          id: t.id,
          type: 'Formateur',
          title: t.fullName,
          subtitle: t.specialties.slice(0, 2).join(' · '),
          to: `/formateurs/${t.id}`,
        })
      );

    return results.slice(0, 10);
  }, [db.participants, db.sessions, db.trainers, db.trainings, searchQuery]);

  const alerts = useMemo(() => computeActionAlerts(db), [db]);

  // Contextual quick action depending on current route
  const contextualAction = useMemo(() => {
    const path = location.pathname;
    if (path.startsWith('/formations')) {
      return { label: 'Nouvelle formation', to: '/formations?action=new' };
    }
    if (path.startsWith('/sessions')) {
      return { label: 'Planifier session', to: '/sessions?action=new' };
    }
    if (path.startsWith('/participants')) {
      return { label: 'Nouveau participant', to: '/participants?action=new' };
    }
    if (path.startsWith('/formateurs')) {
      return { label: 'Nouveau formateur', to: '/formateurs?action=new' };
    }
    if (path.startsWith('/inscriptions')) {
      return { label: 'Nouvelle inscription', to: '/inscriptions?action=new' };
    }
    if (path.startsWith('/evaluations')) {
      return { label: 'Saisir évaluation', to: '/evaluations?action=new' };
    }
    if (path.startsWith('/documents')) {
      return { label: 'Ajouter document', to: '/documents?action=new' };
    }
    return { label: 'Nouvelle inscription', to: '/inscriptions?action=new' };
  }, [location.pathname]);

  const ThemeIcon =
    themeMode === 'dark' ? Moon : themeMode === 'light' ? Sun : Monitor;

  return (
    <header className="h-14 shrink-0 bg-white dark:bg-[#292943] border-b border-[#1A1A2E]/10 dark:border-white/10 px-2.5 sm:px-3.5 flex items-center justify-between gap-2.5 shadow-[0_1px_2px_rgba(26,26,46,0.03)]">
      {/* Left: Mobile Menu + Breadcrumbs */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Ouvrir le menu de navigation"
          className="md:hidden p-1.5 rounded-[6px] text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-[13px] min-w-0">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.to + idx}>
                {idx > 0 && (
                  <ChevronRight className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4] shrink-0" />
                )}
                {isLast ? (
                  <span className="font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] truncate max-w-[200px] sm:max-w-[340px]">
                    {crumb.label}
                  </span>
                ) : (
                  <Link
                    to={crumb.to}
                    className="text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#5B5BD6] dark:hover:text-[#8989FF] whitespace-nowrap transition-colors hidden sm:inline"
                  >
                    {crumb.label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Right: Global Search + Notifications + Theme + Contextual Action + Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Global Search */}
        <div ref={searchRef} className="relative hidden sm:block">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-[#5A5B75] dark:text-[#A9ABC4] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Rechercher formation, session, participant..."
              className="w-56 lg:w-72 pl-8 pr-7 py-1.5 text-[13px] rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/12 dark:border-white/12 text-[#1A1A2E] dark:text-[#F0F0FA] placeholder:text-[#5A5B75] dark:placeholder:text-[#A9ABC4] focus:outline-none focus:border-[#5B5BD6] dark:focus:border-[#8989FF] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Effacer la recherche"
                className="absolute right-2 text-[#5A5B75] hover:text-[#1A1A2E] dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute right-0 mt-1.5 w-80 sm:w-96 bg-white dark:bg-[#22223A] border border-[#1A1A2E]/15 dark:border-white/15 rounded-[6px] shadow-xl z-50 overflow-hidden">
              <div className="px-3 py-2 border-b border-[#1A1A2E]/10 dark:border-white/10 text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                Résultats ({searchResults.length})
              </div>
              {searchResults.length === 0 ? (
                <div className="px-3 py-5 text-center text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                  Aucun résultat pour « {searchQuery} »
                </div>
              ) : (
                <ul className="max-h-80 overflow-y-auto divide-y divide-[#1A1A2E]/6 dark:divide-white/6">
                  {searchResults.map((res) => {
                    const Icon =
                      res.type === 'Formation'
                        ? BookOpen
                        : res.type === 'Session'
                        ? CalendarDays
                        : res.type === 'Participant'
                        ? Users
                        : UserCheck;
                    return (
                      <li key={res.type + res.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                            navigate(res.to);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left hover:bg-[#F0F0FA] dark:hover:bg-white/8 transition-colors"
                        >
                          <Icon className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] truncate">
                              {res.title}
                            </div>
                            <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] truncate">
                              {res.type} · {res.subtitle}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Notifications (calculated from real pending actions) */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications et actions à suivre"
            className="relative p-2 rounded-[6px] border border-[#1A1A2E]/10 dark:border-white/10 text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-[4px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {alerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 bg-white dark:bg-[#22223A] border border-[#1A1A2E]/15 dark:border-white/15 rounded-[6px] shadow-xl z-50 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#1A1A2E]/10 dark:border-white/10">
                <span className="text-xs font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                  Actions à suivre ({alerts.length})
                </span>
                <span className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                  Calculé en direct
                </span>
              </div>
              {alerts.length === 0 ? (
                <div className="px-3 py-6 text-center text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                  Aucune action urgente en attente.
                </div>
              ) : (
                <ul className="max-h-72 overflow-y-auto divide-y divide-[#1A1A2E]/6 dark:divide-white/6">
                  {alerts.map((alert) => (
                    <li key={alert.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(alert.linkTo);
                        }}
                        className="w-full px-3 py-2.5 text-left hover:bg-[#F0F0FA] dark:hover:bg-white/8 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                            {alert.title}
                          </span>
                          <span className="text-[10px] font-medium text-[#5B5BD6] dark:text-[#8989FF]">
                            {alert.category}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] truncate mt-0.5">
                          {alert.detail}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Theme Switcher */}
        <div ref={themeRef} className="relative">
          <button
            type="button"
            onClick={() => setThemeMenuOpen((v) => !v)}
            title="Changer de thème"
            aria-label="Sélecteur de thème"
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-[6px] border border-[#1A1A2E]/10 dark:border-white/10 text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10 transition-colors"
          >
            <ThemeIcon className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">
              {themeMode === 'light'
                ? 'Clair'
                : themeMode === 'dark'
                ? 'Sombre'
                : 'Système'}
            </span>
          </button>

          {themeMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-36 bg-white dark:bg-[#22223A] border border-[#1A1A2E]/15 dark:border-white/15 rounded-[6px] shadow-xl z-50 py-1">
              {(
                [
                  { mode: 'light', label: 'Clair', icon: Sun },
                  { mode: 'dark', label: 'Sombre', icon: Moon },
                  { mode: 'system', label: 'Système', icon: Monitor },
                ] as const
              ).map(({ mode, label, icon: Icon }) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setThemeMode(mode);
                    setThemeMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs text-left ${
                    themeMode === mode
                      ? 'bg-[#E7E7FA] dark:bg-[#8989FF]/20 text-[#5B5BD6] dark:text-[#8989FF] font-semibold'
                      : 'text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contextual Action */}
        <button
          type="button"
          onClick={() => navigate(contextualAction.to)}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] hover:bg-[#4A4AC2] dark:hover:bg-[#9C9CFF] text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{contextualAction.label}</span>
        </button>

        {/* Quick Profile Access with User Photo (always visible in top navigation) */}
        <button
          type="button"
          onClick={onOpenProfileModal}
          title={`${db.userProfile.fullName} — ${db.userProfile.role}`}
          aria-label="Ouvrir le profil utilisateur"
          className="inline-flex items-center gap-2 p-1 pr-2 rounded-[6px] border border-[#1A1A2E]/12 dark:border-white/12 bg-[#F7F7FC] dark:bg-[#22223A] hover:border-[#5B5BD6]/50 dark:hover:border-[#8989FF]/50 transition-colors shrink-0"
        >
          {!avatarError && db.userProfile.avatarUrl ? (
            <img
              src={db.userProfile.avatarUrl}
              alt={db.userProfile.fullName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-8 h-8 rounded-[6px] object-cover shrink-0 border border-[#5B5BD6]/20 dark:border-[#8989FF]/25"
            />
          ) : (
            <span className="w-8 h-8 rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] text-xs font-semibold flex items-center justify-center shrink-0">
              {getInitials(db.userProfile.fullName)}
            </span>
          )}
          <div className="hidden xl:flex flex-col items-start leading-tight max-w-[130px]">
            <span className="text-[13px] font-semibold text-[#1A1A2E] dark:text-[#F0F0FA] truncate w-full">
              {db.userProfile.fullName.split(' ')[0]}
            </span>
            <span className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] truncate w-full">
              Coordinatrice
            </span>
          </div>
        </button>
      </div>
    </header>
  );
};
