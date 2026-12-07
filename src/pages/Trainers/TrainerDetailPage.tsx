import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarDays, Mail, Phone } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';
import { StatusTag } from '@/src/components/ui/StatusTag';
import { formatDateRangeFR } from '@/src/utils/format';

export const TrainerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { db } = useSkillTrack();

  const trainer = db.trainers.find((t) => t.id === id);

  const leadTrainings = useMemo(
    () => db.trainings.filter((t) => t.leadTrainerId === id),
    [db.trainings, id]
  );

  const sessions = useMemo(
    () =>
      db.sessions
        .filter((s) => s.trainerId === id)
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [db.sessions, id]
  );

  const upcoming = sessions.filter(
    (s) => s.status === 'Planifiée' || s.status === 'En cours'
  );
  const completed = sessions.filter((s) => s.status === 'Terminée');

  const sessionEvaluations = useMemo(() => {
    const sesIds = new Set(sessions.map((s) => s.id));
    return db.evaluations.filter((e) => sesIds.has(e.sessionId));
  }, [db.evaluations, sessions]);

  if (!trainer) {
    return (
      <div className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-8 text-center">
        <p className="text-sm font-semibold">Formateur introuvable</p>
        <Link
          to="/formateurs"
          className="inline-block mt-3 text-xs text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
        >
          Retour aux formateurs
        </Link>
      </div>
    );
  }

  const avgScore =
    sessionEvaluations.length > 0
      ? Math.round(
          sessionEvaluations.reduce((s, e) => s + e.totalScore, 0) /
            sessionEvaluations.length
        )
      : null;

  return (
    <div className="space-y-4">
      <div>
        <Link
          to="/formateurs"
          className="inline-flex items-center gap-1 text-xs text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#5B5BD6] mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Retour aux formateurs</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-[#1A1A2E] dark:text-[#F0F0FA]">
            {trainer.fullName}
          </h1>
          <StatusTag status={trainer.status} />
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-1">
          <span className="font-mono-tabular">{trainer.code}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Mail className="w-3.5 h-3.5" />
            {trainer.email}
          </span>
          <span>·</span>
          <span className="inline-flex items-center gap-1 font-mono-tabular">
            <Phone className="w-3.5 h-3.5" />
            {trainer.phone}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Profile & Specialties */}
        <div className="space-y-4">
          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4 space-y-3 text-xs">
            <h2 className="text-sm font-semibold">Profil & Disponibilités</h2>
            <p className="text-[#5A5B75] dark:text-[#A9ABC4] leading-relaxed">
              {trainer.bio}
            </p>
            <div className="pt-2 border-t border-[#1A1A2E]/8 dark:border-white/8">
              <div className="text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4]">
                Disponibilités indicatives
              </div>
              <div className="font-medium mt-0.5">{trainer.availability}</div>
            </div>
            <div className="pt-2 border-t border-[#1A1A2E]/8 dark:border-white/8">
              <div className="text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4] mb-1.5">
                Spécialités
              </div>
              <div className="flex flex-wrap gap-1.5">
                {trainer.specialties.map((sp) => (
                  <span
                    key={sp}
                    className="px-2 py-0.5 rounded-[4px] bg-[#E7E7FA] dark:bg-[#8989FF]/15 text-[#5B5BD6] dark:text-[#8989FF] font-medium"
                  >
                    {sp}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-[#1A1A2E]/8 dark:border-white/8">
              <div className="text-[11px] font-semibold text-[#5A5B75] dark:text-[#A9ABC4] mb-1.5">
                Compétences clés
              </div>
              <div className="text-[#1A1A2E] dark:text-[#F0F0FA]">
                {trainer.skills.join(' · ')}
              </div>
            </div>
          </section>

          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <BookOpen className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
              <h2>Formations associées ({leadTrainings.length})</h2>
            </div>
            <ul className="space-y-1.5">
              {leadTrainings.map((t) => (
                <li key={t.id}>
                  <Link
                    to={`/formations/${t.id}`}
                    className="text-[#5B5BD6] dark:text-[#8989FF] hover:underline font-medium"
                  >
                    {t.code} — {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Upcoming & Past Sessions + Evaluations */}
        <div className="lg:col-span-2 space-y-4">
          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold mb-3">
              <CalendarDays className="w-4 h-4 text-[#5B5BD6] dark:text-[#8989FF]" />
              <h2>Calendrier à venir ({upcoming.length})</h2>
            </div>
            {upcoming.length === 0 ? (
              <p className="text-xs text-[#5A5B75]">Aucune session à venir.</p>
            ) : (
              <div className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
                {upcoming.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <Link
                        to={`/sessions/${s.id}`}
                        className="font-semibold text-[#5B5BD6] dark:text-[#8989FF] hover:underline"
                      >
                        {s.name}
                      </Link>
                      <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                        {formatDateRangeFR(s.startDate, s.endDate)} · {s.location}
                      </div>
                    </div>
                    <StatusTag status={s.status} compact />
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px] p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">
                Historique des sessions réalisées ({completed.length})
              </h2>
              {avgScore !== null && (
                <span className="text-xs font-mono-tabular font-semibold text-[#43866C]">
                  Score moyen évaluations : {avgScore} %
                </span>
              )}
            </div>
            <div className="divide-y divide-[#1A1A2E]/8 dark:divide-white/8 text-xs">
              {completed.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <Link
                      to={`/sessions/${s.id}`}
                      className="font-medium hover:text-[#5B5BD6] dark:hover:text-[#8989FF]"
                    >
                      {s.name}
                    </Link>
                    <div className="text-[11px] text-[#5A5B75] dark:text-[#A9ABC4]">
                      {formatDateRangeFR(s.startDate, s.endDate)} · {s.location}
                    </div>
                  </div>
                  <StatusTag status={s.status} compact />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
