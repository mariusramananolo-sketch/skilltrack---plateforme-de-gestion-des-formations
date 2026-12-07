import React from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  XCircle,
} from 'lucide-react';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'neutral';

const STATUS_TONE_MAP: Record<string, Tone> = {
  // Trainings
  Active: 'success',
  Planifiée: 'info',
  Clôturée: 'neutral',
  Archivée: 'neutral',
  // Sessions
  'En cours': 'accent',
  Terminée: 'success',
  Annulée: 'danger',
  // Participants & Trainers
  Actif: 'success',
  'En formation': 'accent',
  Archivé: 'neutral',
  Disponible: 'success',
  'En mission': 'info',
  Indisponible: 'warning',
  // Enrollments
  Confirmée: 'success',
  'En attente': 'warning',
  "Sur liste d'attente": 'warning',
  // Attendance
  Présent: 'success',
  Retard: 'warning',
  Excusé: 'info',
  Absent: 'danger',
};

const TONE_STYLES: Record<Tone, string> = {
  success:
    'text-[#43866C] dark:text-[#66B898] bg-[#43866C]/10 dark:bg-[#43866C]/20 border-[#43866C]/25',
  warning:
    'text-[#9A682C] dark:text-[#E2AD6E] bg-[#C28B4D]/12 dark:bg-[#C28B4D]/20 border-[#C28B4D]/30',
  danger:
    'text-[#A0454C] dark:text-[#DF8990] bg-[#B85E65]/12 dark:bg-[#B85E65]/20 border-[#B85E65]/30',
  info:
    'text-[#446B96] dark:text-[#86AED9] bg-[#5C83AD]/12 dark:bg-[#5C83AD]/20 border-[#5C83AD]/30',
  accent:
    'text-[#5B5BD6] dark:text-[#9D9DFF] bg-[#E7E7FA] dark:bg-[#8989FF]/18 border-[#5B5BD6]/25 dark:border-[#8989FF]/30',
  neutral:
    'text-[#4E4F6B] dark:text-[#B5B7CE] bg-[#1A1A2E]/[0.05] dark:bg-white/[0.07] border-[#1A1A2E]/12 dark:border-white/12',
};

function renderIcon(tone: Tone, status: string) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  if (status === 'En cours') return <PlayCircle className={cls} />;
  if (status === 'Planifiée' || status === 'En attente' || status === 'Retard')
    return <Clock className={cls} />;
  if (status === 'Archivé' || status === 'Archivée') return <Archive className={cls} />;
  if (status === "Sur liste d'attente") return <PauseCircle className={cls} />;
  switch (tone) {
    case 'success':
      return <CheckCircle2 className={cls} />;
    case 'danger':
      return <XCircle className={cls} />;
    case 'warning':
      return <AlertCircle className={cls} />;
    default:
      return <CheckCircle2 className={cls} />;
  }
}

interface StatusTagProps {
  status: string;
  toneOverride?: Tone;
  compact?: boolean;
}

export const StatusTag: React.FC<StatusTagProps> = ({
  status,
  toneOverride,
  compact = false,
}) => {
  const tone = toneOverride ?? STATUS_TONE_MAP[status] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border font-medium whitespace-nowrap shrink-0 ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
      } ${TONE_STYLES[tone]}`}
    >
      {renderIcon(tone, status)}
      <span>{status}</span>
    </span>
  );
};
