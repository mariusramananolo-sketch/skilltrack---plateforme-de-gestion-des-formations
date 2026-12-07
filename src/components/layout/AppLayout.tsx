import React, { useState } from 'react';
import { LogIn, ShieldAlert } from 'lucide-react';
import { Sidebar } from '@/src/components/navigation/Sidebar';
import { Topbar } from '@/src/components/navigation/Topbar';
import { ToastContainer } from '@/src/components/feedback/ToastContainer';
import { Modal } from '@/src/components/ui/Modal';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { getInitials } from '@/src/utils/format';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { db, updateUserProfile, simulatedSignedOut, setSimulatedSignedOut } =
    useSkillTrack();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: db.userProfile.fullName,
    role: db.userProfile.role,
    email: db.userProfile.email,
    organization: db.userProfile.organization,
    location: db.userProfile.location,
  });

  const handleOpenProfile = () => {
    setProfileForm({
      fullName: db.userProfile.fullName,
      role: db.userProfile.role,
      email: db.userProfile.email,
      organization: db.userProfile.organization,
      location: db.userProfile.location,
    });
    setProfileModalOpen(true);
  };

  if (simulatedSignedOut) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[#F0F0FA] dark:bg-[#19192D]">
        <div className="w-full max-w-md bg-white dark:bg-[#292943] border border-[#1A1A2E]/12 dark:border-white/12 rounded-[8px] p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] flex items-center justify-center text-white dark:text-[#19192D] font-bold text-sm">
              ST
            </div>
            <div>
              <h1 className="text-base font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
                SkillTrack — Session fermée
              </h1>
              <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                Déconnexion simulée effectuée
              </p>
            </div>
          </div>
          <div className="p-3 rounded-[6px] bg-[#F7F7FC] dark:bg-[#22223A] border border-[#1A1A2E]/8 dark:border-white/8 text-xs text-[#5A5B75] dark:text-[#A9ABC4] flex items-start gap-2 mb-5">
            <ShieldAlert className="w-4 h-4 text-[#5C83AD] shrink-0 mt-0.5" />
            <span>
              Environnement de démonstration frontend. Vos modifications locales restent
              conservées dans votre navigateur.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSimulatedSignedOut(false)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] text-xs font-semibold hover:bg-[#4A4AC2] transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Reprendre la session ({db.userProfile.fullName})</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F0F0FA] dark:bg-[#19192D]">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenProfileModal={handleOpenProfile}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Topbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenProfileModal={handleOpenProfile}
        />

        <main className="flex-1 overflow-y-auto px-2.5 sm:px-3.5 py-2.5 sm:py-3">
          <div className="w-full">{children}</div>

          <footer className="w-full mt-5 pt-2.5 pb-1 border-t border-[#1A1A2E]/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A5B75] dark:text-[#A9ABC4] no-print">
            <span>
              Démonstration interactive — Données fictives — Environnement de présentation
            </span>
            <span>SkillTrack · {db.preferences.organizationName}</span>
          </footer>
        </main>
      </div>

      {/* User Profile Modal */}
      <Modal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Mon profil"
        subtitle="Compte de démonstration enregistré localement"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 text-[#1A1A2E] dark:text-[#F0F0FA]"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                updateUserProfile(profileForm);
                setProfileModalOpen(false);
              }}
              className="px-3.5 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
            >
              Enregistrer le profil
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#1A1A2E]/10 dark:border-white/10">
            {db.userProfile.avatarUrl ? (
              <img
                src={db.userProfile.avatarUrl}
                alt={db.userProfile.fullName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-[6px] object-cover border border-[#1A1A2E]/10"
              />
            ) : (
              <div className="w-12 h-12 rounded-[6px] bg-[#5B5BD6] text-white flex items-center justify-center font-semibold">
                {getInitials(db.userProfile.fullName)}
              </div>
            )}
            <div>
              <div className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                {db.userProfile.fullName}
              </div>
              <div className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
                {db.userProfile.role} · {db.userProfile.organization}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Nom complet
              </label>
              <input
                type="text"
                value={profileForm.fullName}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 text-[#1A1A2E] dark:text-[#F0F0FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Fonction
              </label>
              <input
                type="text"
                value={profileForm.role}
                onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 text-[#1A1A2E] dark:text-[#F0F0FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Email
              </label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 text-[#1A1A2E] dark:text-[#F0F0FA]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#1A1A2E] dark:text-[#F0F0FA] mb-1">
                Localisation
              </label>
              <input
                type="text"
                value={profileForm.location}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, location: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 text-[#1A1A2E] dark:text-[#F0F0FA]"
              />
            </div>
          </div>
        </div>
      </Modal>

      <ToastContainer />
    </div>
  );
};
