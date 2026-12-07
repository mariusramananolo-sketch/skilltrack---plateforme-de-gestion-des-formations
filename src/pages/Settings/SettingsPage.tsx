import React, { useState } from 'react';
import { Monitor, Moon, RotateCcw, Save, Sun } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { useTheme } from '@/src/context/ThemeContext';
import { ConfirmModal } from '@/src/components/feedback/ConfirmModal';

export const SettingsPage: React.FC = () => {
  const { db, updatePreferences, resetDemoData } = useSkillTrack();
  const { themeMode, setThemeMode } = useTheme();

  const [form, setForm] = useState({
    organizationName: db.preferences.organizationName,
    defaultCity: db.preferences.defaultCity,
    defaultSessionCapacity: db.preferences.defaultSessionCapacity,
    defaultEvaluationScale: db.preferences.defaultEvaluationScale,
    defaultCriteriaText: db.preferences.defaultCriteria.join(', '),
  });
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const criteria = form.defaultCriteriaText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    updatePreferences({
      organizationName: form.organizationName.trim() || 'SkillTrack',
      defaultCity: form.defaultCity.trim() || 'Antananarivo',
      defaultSessionCapacity: Number(form.defaultSessionCapacity) || 14,
      defaultEvaluationScale: Number(form.defaultEvaluationScale) || 20,
      defaultCriteria:
        criteria.length > 0
          ? criteria
          : ['Compréhension', 'Application pratique', 'Participation'],
    });
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
          Paramètres & Préférences
        </h1>
        <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
          Apparence de l’interface, paramètres par défaut et gestion des données locales
        </p>
      </div>

      {/* Theme Appearance */}
      <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 space-y-3">
        <h2 className="text-sm font-semibold">Thème de l’interface</h2>
        <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
          Le mode clair est sélectionné par défaut. Votre préférence est conservée dans le
          navigateur.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                mode: 'light',
                label: 'Mode clair',
                desc: 'Fond #F0F0FA et surfaces blanches',
                icon: Sun,
              },
              {
                mode: 'dark',
                label: 'Mode sombre',
                desc: 'Fond #19192D et panneaux #292943',
                icon: Moon,
              },
              {
                mode: 'system',
                label: 'Système',
                desc: 'Suit les préférences du système',
                icon: Monitor,
              },
            ] as const
          ).map(({ mode, label, desc, icon: Icon }) => {
            const active = themeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                className={`p-3.5 rounded-[6px] border text-left transition-colors ${
                  active
                    ? 'bg-[#E7E7FA] dark:bg-[#8989FF]/20 border-[#5B5BD6] dark:border-[#8989FF]'
                    : 'bg-[#F7F7FC] dark:bg-[#22223A] border-[#1A1A2E]/10 dark:border-white/10 hover:border-[#5B5BD6]/50'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Icon className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
                  <span>{label}</span>
                </div>
                <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4] mt-1">
                  {desc}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Organization & Pedagogical Defaults */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 space-y-4 text-xs"
      >
        <h2 className="text-sm font-semibold">Paramètres organisationnels</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium mb-1">Nom de l’organisation</label>
            <input
              type="text"
              value={form.organizationName}
              onChange={(e) =>
                setForm((f) => ({ ...f, organizationName: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Ville par défaut</label>
            <input
              type="text"
              value={form.defaultCity}
              onChange={(e) => setForm((f) => ({ ...f, defaultCity: e.target.value }))}
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">
              Capacité standard des sessions
            </label>
            <input
              type="number"
              min={1}
              value={form.defaultSessionCapacity}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  defaultSessionCapacity: Number(e.target.value),
                }))
              }
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 font-mono-tabular"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">
              Barème maximal par critère d’évaluation
            </label>
            <input
              type="number"
              min={5}
              max={100}
              value={form.defaultEvaluationScale}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  defaultEvaluationScale: Number(e.target.value),
                }))
              }
              className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15 font-mono-tabular"
            />
          </div>
        </div>

        <div>
          <label className="block font-medium mb-1">
            Critères d’évaluation par défaut (séparés par des virgules)
          </label>
          <input
            type="text"
            value={form.defaultCriteriaText}
            onChange={(e) =>
              setForm((f) => ({ ...f, defaultCriteriaText: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-[6px] bg-[#F7F7FC] dark:bg-[#19192D] border border-[#1A1A2E]/15 dark:border-white/15"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Enregistrer les préférences</span>
          </button>
        </div>
      </form>

      {/* Reset LocalStorage Demo Data */}
      <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Données de démonstration (LocalStorage)</h2>
          <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
            Réinitialise toutes les formations, sessions, inscriptions, présences et
            évaluations aux valeurs initiales.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResetModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#B85E65]/40 text-[#B85E65] hover:bg-[#B85E65]/10"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Réinitialiser les données</span>
        </button>
      </section>

      <ConfirmModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirm={resetDemoData}
        title="Réinitialiser les données de démonstration"
        message="Toutes vos créations et modifications stockées dans ce navigateur seront remplacées par le jeu de données fictives initial."
        confirmLabel="Réinitialiser"
        danger
      />
    </div>
  );
};
