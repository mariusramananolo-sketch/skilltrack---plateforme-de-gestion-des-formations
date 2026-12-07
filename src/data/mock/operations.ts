import {
  AttendanceRecord,
  AttendanceStatus,
  DocumentItem,
  Enrollment,
  Evaluation,
  EvaluationCriterionScore,
  EvaluationType,
  ParticipantSkill,
} from '@/src/types';

function computeEvalTotal(criteria: EvaluationCriterionScore[]): number {
  const sum = criteria.reduce((acc, c) => acc + c.score, 0);
  const max = criteria.reduce((acc, c) => acc + c.maxScore, 0);
  if (max <= 0) return 0;
  return Math.round((sum / max) * 100);
}

function makeEval(
  id: string,
  sessionId: string,
  trainingId: string,
  participantId: string,
  type: EvaluationType,
  date: string,
  scores: [number, number, number, number, number],
  comments: string
): Evaluation {
  const criteriaNames = [
    'Compréhension',
    'Application pratique',
    'Participation',
    'Autonomie',
    'Maîtrise des notions',
  ];
  const criteriaScores: EvaluationCriterionScore[] = criteriaNames.map((criterion, idx) => ({
    criterion,
    score: scores[idx],
    maxScore: 20,
  }));
  return {
    id,
    sessionId,
    trainingId,
    participantId,
    type,
    date,
    criteriaScores,
    totalScore: computeEvalTotal(criteriaScores),
    comments,
  };
}

export const INITIAL_ENROLLMENTS: Enrollment[] = [
  // ses-01 (fmt-1, Terminée, cap 12)
  { id: 'enr-001', participantId: 'prt-01', trainingId: 'fmt-1', sessionId: 'ses-01', enrolledAt: '2026-06-20', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-002', participantId: 'prt-02', trainingId: 'fmt-1', sessionId: 'ses-01', enrolledAt: '2026-06-21', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-003', participantId: 'prt-05', trainingId: 'fmt-1', sessionId: 'ses-01', enrolledAt: '2026-06-22', status: 'Terminée', mode: 'Institutionnelle' },
  { id: 'enr-004', participantId: 'prt-07', trainingId: 'fmt-1', sessionId: 'ses-01', enrolledAt: '2026-06-24', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-005', participantId: 'prt-11', trainingId: 'fmt-1', sessionId: 'ses-01', enrolledAt: '2026-06-25', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-006', participantId: 'prt-21', trainingId: 'fmt-1', sessionId: 'ses-01', enrolledAt: '2026-06-27', status: 'Terminée', mode: 'Entreprise' },

  // ses-02 (fmt-2, Terminée, cap 14)
  { id: 'enr-007', participantId: 'prt-03', trainingId: 'fmt-2', sessionId: 'ses-02', enrolledAt: '2026-07-02', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-008', participantId: 'prt-08', trainingId: 'fmt-2', sessionId: 'ses-02', enrolledAt: '2026-07-03', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-009', participantId: 'prt-12', trainingId: 'fmt-2', sessionId: 'ses-02', enrolledAt: '2026-07-04', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-010', participantId: 'prt-17', trainingId: 'fmt-2', sessionId: 'ses-02', enrolledAt: '2026-07-06', status: 'Terminée', mode: 'En ligne' },
  { id: 'enr-011', participantId: 'prt-26', trainingId: 'fmt-2', sessionId: 'ses-02', enrolledAt: '2026-07-08', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-012', participantId: 'prt-48', trainingId: 'fmt-2', sessionId: 'ses-02', enrolledAt: '2026-07-10', status: 'Terminée', mode: 'Directe' },

  // ses-03 (fmt-3, Terminée, cap 12)
  { id: 'enr-013', participantId: 'prt-08', trainingId: 'fmt-3', sessionId: 'ses-03', enrolledAt: '2026-07-18', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-014', participantId: 'prt-12', trainingId: 'fmt-3', sessionId: 'ses-03', enrolledAt: '2026-07-19', status: 'Terminée', mode: 'Institutionnelle' },
  { id: 'enr-015', participantId: 'prt-18', trainingId: 'fmt-3', sessionId: 'ses-03', enrolledAt: '2026-07-20', status: 'Terminée', mode: 'Institutionnelle' },
  { id: 'enr-016', participantId: 'prt-20', trainingId: 'fmt-3', sessionId: 'ses-03', enrolledAt: '2026-07-22', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-017', participantId: 'prt-33', trainingId: 'fmt-3', sessionId: 'ses-03', enrolledAt: '2026-07-25', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-018', participantId: 'prt-45', trainingId: 'fmt-3', sessionId: 'ses-03', enrolledAt: '2026-07-26', status: 'Terminée', mode: 'Institutionnelle' },

  // ses-04 (fmt-6, Terminée, cap 15)
  { id: 'enr-019', participantId: 'prt-10', trainingId: 'fmt-6', sessionId: 'ses-04', enrolledAt: '2026-08-01', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-020', participantId: 'prt-14', trainingId: 'fmt-6', sessionId: 'ses-04', enrolledAt: '2026-08-03', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-021', participantId: 'prt-22', trainingId: 'fmt-6', sessionId: 'ses-04', enrolledAt: '2026-08-05', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-022', participantId: 'prt-38', trainingId: 'fmt-6', sessionId: 'ses-04', enrolledAt: '2026-08-07', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-023', participantId: 'prt-40', trainingId: 'fmt-6', sessionId: 'ses-04', enrolledAt: '2026-08-08', status: 'Terminée', mode: 'En ligne' },
  { id: 'enr-024', participantId: 'prt-41', trainingId: 'fmt-6', sessionId: 'ses-04', enrolledAt: '2026-08-10', status: 'Terminée', mode: 'Entreprise' },

  // ses-05 (fmt-8, Terminée, cap 10)
  { id: 'enr-025', participantId: 'prt-02', trainingId: 'fmt-8', sessionId: 'ses-05', enrolledAt: '2026-08-18', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-026', participantId: 'prt-06', trainingId: 'fmt-8', sessionId: 'ses-05', enrolledAt: '2026-08-19', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-027', participantId: 'prt-13', trainingId: 'fmt-8', sessionId: 'ses-05', enrolledAt: '2026-08-21', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-028', participantId: 'prt-28', trainingId: 'fmt-8', sessionId: 'ses-05', enrolledAt: '2026-08-24', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-029', participantId: 'prt-31', trainingId: 'fmt-8', sessionId: 'ses-05', enrolledAt: '2026-08-25', status: 'Terminée', mode: 'Entreprise' },

  // ses-06 (fmt-4, Terminée, cap 12)
  { id: 'enr-030', participantId: 'prt-09', trainingId: 'fmt-4', sessionId: 'ses-06', enrolledAt: '2026-08-28', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-031', participantId: 'prt-16', trainingId: 'fmt-4', sessionId: 'ses-06', enrolledAt: '2026-08-29', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-032', participantId: 'prt-29', trainingId: 'fmt-4', sessionId: 'ses-06', enrolledAt: '2026-09-01', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-033', participantId: 'prt-35', trainingId: 'fmt-4', sessionId: 'ses-06', enrolledAt: '2026-09-03', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-034', participantId: 'prt-44', trainingId: 'fmt-4', sessionId: 'ses-06', enrolledAt: '2026-09-04', status: 'Terminée', mode: 'Entreprise' },

  // ses-07 (fmt-5, Terminée, cap 14)
  { id: 'enr-035', participantId: 'prt-04', trainingId: 'fmt-5', sessionId: 'ses-07', enrolledAt: '2026-09-05', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-036', participantId: 'prt-15', trainingId: 'fmt-5', sessionId: 'ses-07', enrolledAt: '2026-09-06', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-037', participantId: 'prt-25', trainingId: 'fmt-5', sessionId: 'ses-07', enrolledAt: '2026-09-08', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-038', participantId: 'prt-30', trainingId: 'fmt-5', sessionId: 'ses-07', enrolledAt: '2026-09-09', status: 'Terminée', mode: 'Institutionnelle' },
  { id: 'enr-039', participantId: 'prt-39', trainingId: 'fmt-5', sessionId: 'ses-07', enrolledAt: '2026-09-11', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-040', participantId: 'prt-47', trainingId: 'fmt-5', sessionId: 'ses-07', enrolledAt: '2026-09-12', status: 'Terminée', mode: 'Entreprise' },

  // ses-08 (fmt-9, Terminée, cap 12)
  { id: 'enr-041', participantId: 'prt-01', trainingId: 'fmt-9', sessionId: 'ses-08', enrolledAt: '2026-09-16', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-042', participantId: 'prt-05', trainingId: 'fmt-9', sessionId: 'ses-08', enrolledAt: '2026-09-18', status: 'Terminée', mode: 'Institutionnelle' },
  { id: 'enr-043', participantId: 'prt-07', trainingId: 'fmt-9', sessionId: 'ses-08', enrolledAt: '2026-09-19', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-044', participantId: 'prt-21', trainingId: 'fmt-9', sessionId: 'ses-08', enrolledAt: '2026-09-21', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-045', participantId: 'prt-34', trainingId: 'fmt-9', sessionId: 'ses-08', enrolledAt: '2026-09-23', status: 'Terminée', mode: 'Entreprise' },

  // ses-09 (fmt-1, Terminée, cap 14)
  { id: 'enr-046', participantId: 'prt-19', trainingId: 'fmt-1', sessionId: 'ses-09', enrolledAt: '2026-09-28', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-047', participantId: 'prt-24', trainingId: 'fmt-1', sessionId: 'ses-09', enrolledAt: '2026-09-29', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-048', participantId: 'prt-34', trainingId: 'fmt-1', sessionId: 'ses-09', enrolledAt: '2026-10-01', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-049', participantId: 'prt-40', trainingId: 'fmt-1', sessionId: 'ses-09', enrolledAt: '2026-10-03', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-050', participantId: 'prt-46', trainingId: 'fmt-1', sessionId: 'ses-09', enrolledAt: '2026-10-05', status: 'Terminée', mode: 'Directe' },

  // ses-10 (fmt-2, Terminée, cap 15)
  { id: 'enr-051', participantId: 'prt-18', trainingId: 'fmt-2', sessionId: 'ses-10', enrolledAt: '2026-10-08', status: 'Terminée', mode: 'Institutionnelle' },
  { id: 'enr-052', participantId: 'prt-22', trainingId: 'fmt-2', sessionId: 'ses-10', enrolledAt: '2026-10-09', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-053', participantId: 'prt-27', trainingId: 'fmt-2', sessionId: 'ses-10', enrolledAt: '2026-10-10', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-054', participantId: 'prt-32', trainingId: 'fmt-2', sessionId: 'ses-10', enrolledAt: '2026-10-12', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-055', participantId: 'prt-42', trainingId: 'fmt-2', sessionId: 'ses-10', enrolledAt: '2026-10-14', status: 'Terminée', mode: 'Institutionnelle' },

  // ses-11 (fmt-3, Terminée, missing final evals -> action item)
  { id: 'enr-056', participantId: 'prt-23', trainingId: 'fmt-3', sessionId: 'ses-11', enrolledAt: '2026-10-20', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-057', participantId: 'prt-35', trainingId: 'fmt-3', sessionId: 'ses-11', enrolledAt: '2026-10-21', status: 'Terminée', mode: 'Directe' },
  { id: 'enr-058', participantId: 'prt-36', trainingId: 'fmt-3', sessionId: 'ses-11', enrolledAt: '2026-10-22', status: 'Terminée', mode: 'Entreprise' },
  { id: 'enr-059', participantId: 'prt-43', trainingId: 'fmt-3', sessionId: 'ses-11', enrolledAt: '2026-10-24', status: 'Annulée', mode: 'Directe', comments: 'Désistement annoncé 5 jours avant.' },

  // ses-12 (fmt-6, Annulée -> excluded from attendance stats)
  { id: 'enr-060', participantId: 'prt-09', trainingId: 'fmt-6', sessionId: 'ses-12', enrolledAt: '2026-10-28', status: 'Annulée', mode: 'Entreprise', comments: 'Report suite annulation session' },
  { id: 'enr-061', participantId: 'prt-30', trainingId: 'fmt-6', sessionId: 'ses-12', enrolledAt: '2026-10-29', status: 'Annulée', mode: 'Institutionnelle', comments: 'Report suite annulation session' },
  { id: 'enr-062', participantId: 'prt-36', trainingId: 'fmt-6', sessionId: 'ses-12', enrolledAt: '2026-10-30', status: 'Annulée', mode: 'Entreprise', comments: 'Report suite annulation session' },

  // ses-13 (fmt-5, Terminée, missing attendance -> action item)
  { id: 'enr-063', participantId: 'prt-13', trainingId: 'fmt-5', sessionId: 'ses-13', enrolledAt: '2026-11-02', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-064', participantId: 'prt-27', trainingId: 'fmt-5', sessionId: 'ses-13', enrolledAt: '2026-11-03', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-065', participantId: 'prt-37', trainingId: 'fmt-5', sessionId: 'ses-13', enrolledAt: '2026-11-04', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-066', participantId: 'prt-42', trainingId: 'fmt-5', sessionId: 'ses-13', enrolledAt: '2026-11-05', status: 'Confirmée', mode: 'Institutionnelle' },

  // ses-14 (fmt-2, En cours, cap 14)
  { id: 'enr-067', participantId: 'prt-03', trainingId: 'fmt-2', sessionId: 'ses-14', enrolledAt: '2026-11-12', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-068', participantId: 'prt-16', trainingId: 'fmt-2', sessionId: 'ses-14', enrolledAt: '2026-11-14', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-069', participantId: 'prt-29', trainingId: 'fmt-2', sessionId: 'ses-14', enrolledAt: '2026-11-16', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-070', participantId: 'prt-32', trainingId: 'fmt-2', sessionId: 'ses-14', enrolledAt: '2026-11-17', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-071', participantId: 'prt-44', trainingId: 'fmt-2', sessionId: 'ses-14', enrolledAt: '2026-11-18', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-072', participantId: 'prt-48', trainingId: 'fmt-2', sessionId: 'ses-14', enrolledAt: '2026-11-19', status: 'Confirmée', mode: 'Directe' },

  // ses-15 (fmt-6, En cours, cap 12)
  { id: 'enr-073', participantId: 'prt-01', trainingId: 'fmt-6', sessionId: 'ses-15', enrolledAt: '2026-11-14', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-074', participantId: 'prt-05', trainingId: 'fmt-6', sessionId: 'ses-15', enrolledAt: '2026-11-15', status: 'Confirmée', mode: 'Institutionnelle' },
  { id: 'enr-075', participantId: 'prt-14', trainingId: 'fmt-6', sessionId: 'ses-15', enrolledAt: '2026-11-16', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-076', participantId: 'prt-21', trainingId: 'fmt-6', sessionId: 'ses-15', enrolledAt: '2026-11-18', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-077', participantId: 'prt-37', trainingId: 'fmt-6', sessionId: 'ses-15', enrolledAt: '2026-11-20', status: 'Confirmée', mode: 'En ligne' },

  // ses-16 (fmt-1, Planifiée, cap 6 -> FULL + 2 on waitlist!)
  { id: 'enr-078', participantId: 'prt-07', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-18', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-079', participantId: 'prt-12', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-19', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-080', participantId: 'prt-19', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-20', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-081', participantId: 'prt-24', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-21', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-082', participantId: 'prt-34', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-22', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-083', participantId: 'prt-40', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-23', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-084', participantId: 'prt-45', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-25', status: "Sur liste d'attente", mode: 'Institutionnelle', comments: 'Prioritaire si désistement.' },
  { id: 'enr-085', participantId: 'prt-47', trainingId: 'fmt-1', sessionId: 'ses-16', enrolledAt: '2026-11-26', status: "Sur liste d'attente", mode: 'Entreprise' },

  // ses-17 (fmt-4, Planifiée)
  { id: 'enr-086', participantId: 'prt-09', trainingId: 'fmt-4', sessionId: 'ses-17', enrolledAt: '2026-11-21', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-087', participantId: 'prt-16', trainingId: 'fmt-4', sessionId: 'ses-17', enrolledAt: '2026-11-22', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-088', participantId: 'prt-29', trainingId: 'fmt-4', sessionId: 'ses-17', enrolledAt: '2026-11-24', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-089', participantId: 'prt-44', trainingId: 'fmt-4', sessionId: 'ses-17', enrolledAt: '2026-11-27', status: 'En attente', mode: 'Entreprise', comments: 'En attente de validation RH.' },
  { id: 'enr-090', participantId: 'prt-46', trainingId: 'fmt-4', sessionId: 'ses-17', enrolledAt: '2026-11-28', status: 'En attente', mode: 'Directe' },

  // ses-18 (fmt-9, Planifiée)
  { id: 'enr-091', participantId: 'prt-01', trainingId: 'fmt-9', sessionId: 'ses-18', enrolledAt: '2026-11-23', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-092', participantId: 'prt-07', trainingId: 'fmt-9', sessionId: 'ses-18', enrolledAt: '2026-11-24', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-093', participantId: 'prt-21', trainingId: 'fmt-9', sessionId: 'ses-18', enrolledAt: '2026-11-26', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-094', participantId: 'prt-34', trainingId: 'fmt-9', sessionId: 'ses-18', enrolledAt: '2026-11-29', status: 'En attente', mode: 'Entreprise' },

  // ses-19, ses-20, ses-21 (2027 Planifiée)
  { id: 'enr-095', participantId: 'prt-17', trainingId: 'fmt-3', sessionId: 'ses-19', enrolledAt: '2026-11-28', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-096', participantId: 'prt-33', trainingId: 'fmt-3', sessionId: 'ses-19', enrolledAt: '2026-11-30', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-097', participantId: 'prt-48', trainingId: 'fmt-7', sessionId: 'ses-20', enrolledAt: '2026-12-01', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-098', participantId: 'prt-13', trainingId: 'fmt-7', sessionId: 'ses-20', enrolledAt: '2026-12-02', status: 'En attente', mode: 'Entreprise' },
  { id: 'enr-099', participantId: 'prt-04', trainingId: 'fmt-10', sessionId: 'ses-21', enrolledAt: '2026-12-02', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-100', participantId: 'prt-15', trainingId: 'fmt-10', sessionId: 'ses-21', enrolledAt: '2026-12-03', status: 'Confirmée', mode: 'Entreprise' },
  { id: 'enr-101', participantId: 'prt-25', trainingId: 'fmt-10', sessionId: 'ses-21', enrolledAt: '2026-12-03', status: 'Confirmée', mode: 'Directe' },
  { id: 'enr-102', participantId: 'prt-39', trainingId: 'fmt-10', sessionId: 'ses-21', enrolledAt: '2026-12-04', status: 'En attente', mode: 'Entreprise' },
];

function att(
  id: string,
  enrollmentId: string,
  sessionId: string,
  participantId: string,
  status: AttendanceStatus,
  updatedAt: string,
  arrivalTime?: string,
  comment?: string
): AttendanceRecord {
  return { id, enrollmentId, sessionId, participantId, status, arrivalTime, comment, updatedAt };
}

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  // ses-01
  att('att-001', 'enr-001', 'ses-01', 'prt-01', 'Présent', '2026-07-09', '08:25'),
  att('att-002', 'enr-002', 'ses-01', 'prt-02', 'Présent', '2026-07-09', '08:20'),
  att('att-003', 'enr-003', 'ses-01', 'prt-05', 'Retard', '2026-07-09', '08:50', 'Retard transport jour 2'),
  att('att-004', 'enr-004', 'ses-01', 'prt-07', 'Présent', '2026-07-09', '08:18'),
  att('att-005', 'enr-005', 'ses-01', 'prt-11', 'Absent', '2026-07-09', undefined, 'Urgence usine'),
  att('att-006', 'enr-006', 'ses-01', 'prt-21', 'Présent', '2026-07-09', '08:28'),

  // ses-02
  att('att-007', 'enr-007', 'ses-02', 'prt-03', 'Présent', '2026-07-22', '08:25'),
  att('att-008', 'enr-008', 'ses-02', 'prt-08', 'Présent', '2026-07-22', '08:30'),
  att('att-009', 'enr-009', 'ses-02', 'prt-12', 'Présent', '2026-07-22', '08:15'),
  att('att-010', 'enr-010', 'ses-02', 'prt-17', 'Excusé', '2026-07-22', undefined, 'Justificatif médical transmis'),
  att('att-011', 'enr-011', 'ses-02', 'prt-26', 'Présent', '2026-07-22', '08:22'),
  att('att-012', 'enr-012', 'ses-02', 'prt-48', 'Présent', '2026-07-22', '08:29'),

  // ses-03
  att('att-013', 'enr-013', 'ses-03', 'prt-08', 'Présent', '2026-08-07', '08:20'),
  att('att-014', 'enr-014', 'ses-03', 'prt-12', 'Présent', '2026-08-07', '08:24'),
  att('att-015', 'enr-015', 'ses-03', 'prt-18', 'Présent', '2026-08-07', '08:15'),
  att('att-016', 'enr-016', 'ses-03', 'prt-20', 'Retard', '2026-08-07', '09:05', 'Livraison matinale'),
  att('att-017', 'enr-017', 'ses-03', 'prt-33', 'Présent', '2026-08-07', '08:27'),
  att('att-018', 'enr-018', 'ses-03', 'prt-45', 'Présent', '2026-08-07', '08:19'),

  // ses-04
  att('att-019', 'enr-019', 'ses-04', 'prt-10', 'Présent', '2026-08-20', '08:21'),
  att('att-020', 'enr-020', 'ses-04', 'prt-14', 'Présent', '2026-08-20', '08:26'),
  att('att-021', 'enr-021', 'ses-04', 'prt-22', 'Présent', '2026-08-20', '08:30'),
  att('att-022', 'enr-022', 'ses-04', 'prt-38', 'Absent', '2026-08-20', undefined, 'Absence non justifiée'),
  att('att-023', 'enr-023', 'ses-04', 'prt-40', 'Présent', '2026-08-20', '08:22'),
  att('att-024', 'enr-024', 'ses-04', 'prt-41', 'Présent', '2026-08-20', '08:24'),

  // ses-05
  att('att-025', 'enr-025', 'ses-05', 'prt-02', 'Présent', '2026-09-08', '07:55'),
  att('att-026', 'enr-026', 'ses-05', 'prt-06', 'Présent', '2026-09-08', '08:00'),
  att('att-027', 'enr-027', 'ses-05', 'prt-13', 'Présent', '2026-09-08', '07:58'),
  att('att-028', 'enr-028', 'ses-05', 'prt-28', 'Présent', '2026-09-08', '07:50'),
  att('att-029', 'enr-029', 'ses-05', 'prt-31', 'Retard', '2026-09-08', '08:25', 'Embouteillage Tsaralalàna'),

  // ses-06
  att('att-030', 'enr-030', 'ses-06', 'prt-09', 'Présent', '2026-09-16', '08:20'),
  att('att-031', 'enr-031', 'ses-06', 'prt-16', 'Présent', '2026-09-16', '08:24'),
  att('att-032', 'enr-032', 'ses-06', 'prt-29', 'Présent', '2026-09-16', '08:26'),
  att('att-033', 'enr-033', 'ses-06', 'prt-35', 'Présent', '2026-09-16', '08:18'),
  att('att-034', 'enr-034', 'ses-06', 'prt-44', 'Excusé', '2026-09-16', undefined, 'Déplacement client'),

  // ses-07
  att('att-035', 'enr-035', 'ses-07', 'prt-04', 'Présent', '2026-09-25', '08:20'),
  att('att-036', 'enr-036', 'ses-07', 'prt-15', 'Présent', '2026-09-25', '08:22'),
  att('att-037', 'enr-037', 'ses-07', 'prt-25', 'Présent', '2026-09-25', '08:29'),
  att('att-038', 'enr-038', 'ses-07', 'prt-30', 'Présent', '2026-09-25', '08:15'),
  att('att-039', 'enr-039', 'ses-07', 'prt-39', 'Retard', '2026-09-25', '08:45'),
  att('att-040', 'enr-040', 'ses-07', 'prt-47', 'Présent', '2026-09-25', '08:25'),

  // ses-08
  att('att-041', 'enr-041', 'ses-08', 'prt-01', 'Présent', '2026-10-08', '08:20'),
  att('att-042', 'enr-042', 'ses-08', 'prt-05', 'Présent', '2026-10-08', '08:25'),
  att('att-043', 'enr-043', 'ses-08', 'prt-07', 'Présent', '2026-10-08', '08:27'),
  att('att-044', 'enr-044', 'ses-08', 'prt-21', 'Présent', '2026-10-08', '08:15'),
  att('att-045', 'enr-045', 'ses-08', 'prt-34', 'Présent', '2026-10-08', '08:29'),

  // ses-09
  att('att-046', 'enr-046', 'ses-09', 'prt-19', 'Présent', '2026-10-22', '08:18'),
  att('att-047', 'enr-047', 'ses-09', 'prt-24', 'Présent', '2026-10-22', '08:25'),
  att('att-048', 'enr-048', 'ses-09', 'prt-34', 'Présent', '2026-10-22', '08:22'),
  att('att-049', 'enr-049', 'ses-09', 'prt-40', 'Absent', '2026-10-22', undefined, 'Empêchement professionnel'),
  att('att-050', 'enr-050', 'ses-09', 'prt-46', 'Présent', '2026-10-22', '08:28'),

  // ses-10
  att('att-051', 'enr-051', 'ses-10', 'prt-18', 'Présent', '2026-10-28', '08:20'),
  att('att-052', 'enr-052', 'ses-10', 'prt-22', 'Présent', '2026-10-28', '08:24'),
  att('att-053', 'enr-053', 'ses-10', 'prt-27', 'Présent', '2026-10-28', '08:26'),
  att('att-054', 'enr-054', 'ses-10', 'prt-32', 'Présent', '2026-10-28', '08:19'),
  att('att-055', 'enr-055', 'ses-10', 'prt-42', 'Retard', '2026-10-28', '08:55'),

  // ses-11
  att('att-056', 'enr-056', 'ses-11', 'prt-23', 'Présent', '2026-11-13', '08:22'),
  att('att-057', 'enr-057', 'ses-11', 'prt-35', 'Présent', '2026-11-13', '08:25'),
  att('att-058', 'enr-058', 'ses-11', 'prt-36', 'Présent', '2026-11-13', '08:28'),

  // Note: ses-13 intentionally left WITHOUT attendance records so "Actions à suivre" flags it!
  // ses-14 (En cours) -> partial attendance taken
  att('att-059', 'enr-067', 'ses-14', 'prt-03', 'Présent', '2026-12-04', '08:20'),
  att('att-060', 'enr-068', 'ses-14', 'prt-16', 'Présent', '2026-12-04', '08:26'),
  att('att-061', 'enr-069', 'ses-14', 'prt-29', 'Retard', '2026-12-04', '08:45', 'Arrivée en cours de module 1'),
];

export const INITIAL_EVALUATIONS: Evaluation[] = [
  // ses-01 (initial + final)
  makeEval('evl-001', 'ses-01', 'fmt-1', 'prt-01', 'Évaluation initiale', '2026-07-06', [11, 10, 14, 11, 10], 'Bonnes bases en tenue de caisse, besoin de structurer les prévisions.'),
  makeEval('evl-002', 'ses-01', 'fmt-1', 'prt-01', 'Évaluation finale', '2026-07-09', [17, 16, 18, 16, 17], 'Nette progression sur le plan de trésorerie et le calcul du BFR.'),
  makeEval('evl-003', 'ses-01', 'fmt-1', 'prt-02', 'Évaluation initiale', '2026-07-06', [12, 12, 13, 12, 11], 'Connaissance empirique de la gestion.'),
  makeEval('evl-004', 'ses-01', 'fmt-1', 'prt-02', 'Évaluation finale', '2026-07-09', [18, 17, 17, 18, 17], 'Excellente maîtrise de l’analyse des marges.'),
  makeEval('evl-005', 'ses-01', 'fmt-1', 'prt-05', 'Évaluation initiale', '2026-07-06', [10, 11, 14, 10, 11], 'À l’aise en participation, notions analytiques à consolider.'),
  makeEval('evl-006', 'ses-01', 'fmt-1', 'prt-05', 'Évaluation finale', '2026-07-09', [16, 15, 17, 15, 16], 'Capacité autonome à monter un budget annuel de coopérative.'),
  makeEval('evl-007', 'ses-01', 'fmt-1', 'prt-07', 'Évaluation finale', '2026-07-09', [18, 18, 17, 18, 18], 'Très solide maîtrise financière.'),
  makeEval('evl-008', 'ses-01', 'fmt-1', 'prt-21', 'Évaluation de satisfaction', '2026-07-09', [19, 18, 19, 18, 19], 'Contenu directement applicable dans nos dossiers clients.'),

  // ses-02
  makeEval('evl-009', 'ses-02', 'fmt-2', 'prt-03', 'Évaluation initiale', '2026-07-20', [12, 11, 15, 12, 11], 'Bonne pratique réseaux sociaux, manque de cadrage stratégique.'),
  makeEval('evl-010', 'ses-02', 'fmt-2', 'prt-03', 'Évaluation finale', '2026-07-22', [17, 18, 18, 17, 17], 'Calendrier éditorial et suivi de conversion acquis.'),
  makeEval('evl-011', 'ses-02', 'fmt-2', 'prt-08', 'Évaluation pratique', '2026-07-22', [16, 17, 16, 16, 15], 'Campagne vitrine artisanat réussie.'),
  makeEval('evl-012', 'ses-02', 'fmt-2', 'prt-12', 'Évaluation finale', '2026-07-22', [15, 16, 17, 15, 16], 'Très bonne assimilation des bases digitales.'),

  // ses-03
  makeEval('evl-013', 'ses-03', 'fmt-3', 'prt-08', 'Évaluation initiale', '2026-08-03', [11, 11, 14, 12, 10], 'Projet artisanal prometteur, structuration juridique à préciser.'),
  makeEval('evl-014', 'ses-03', 'fmt-3', 'prt-08', 'Évaluation finale', '2026-08-07', [17, 16, 17, 17, 16], 'Dossier complet de formalisation et plan de lancement prêt.'),
  makeEval('evl-015', 'ses-03', 'fmt-3', 'prt-12', 'Évaluation finale', '2026-08-07', [16, 17, 16, 16, 16], 'Bonne capacité de projection commerciale.'),
  makeEval('evl-016', 'ses-03', 'fmt-3', 'prt-18', 'Évaluation finale', '2026-08-07', [15, 15, 17, 15, 15], 'Progression régulière tout au long de la semaine.'),

  // ses-04
  makeEval('evl-017', 'ses-04', 'fmt-6', 'prt-10', 'Évaluation initiale', '2026-08-18', [10, 9, 13, 10, 9], 'Usage basique du tableur.'),
  makeEval('evl-018', 'ses-04', 'fmt-6', 'prt-10', 'Évaluation finale', '2026-08-20', [17, 17, 16, 16, 17], 'Maîtrise des tableaux croisés dynamiques et formules SI.'),
  makeEval('evl-019', 'ses-04', 'fmt-6', 'prt-14', 'Évaluation finale', '2026-08-20', [16, 16, 17, 16, 15], 'Autonome sur les outils collaboratifs.'),

  // ses-05
  makeEval('evl-020', 'ses-05', 'fmt-8', 'prt-02', 'Évaluation finale', '2026-09-08', [17, 17, 18, 17, 17], 'Posture de direction affirmée.'),
  makeEval('evl-021', 'ses-05', 'fmt-8', 'prt-13', 'Évaluation finale', '2026-09-08', [16, 16, 17, 16, 16], 'Outils d’entretien de suivi assimilés.'),
  makeEval('evl-022', 'ses-05', 'fmt-8', 'prt-28', 'Évaluation de satisfaction', '2026-09-08', [18, 18, 19, 18, 18], 'Cas pratiques adaptés au contexte hôtelier.'),

  // ses-06
  makeEval('evl-023', 'ses-06', 'fmt-4', 'prt-09', 'Évaluation initiale', '2026-09-14', [12, 11, 14, 12, 11], 'Bonne aisance orale, structuration de la négociation à travailler.'),
  makeEval('evl-024', 'ses-06', 'fmt-4', 'prt-09', 'Évaluation finale', '2026-09-16', [17, 18, 18, 17, 17], 'Négociation des conditions B2B parfaitement structurée.'),
  makeEval('evl-025', 'ses-06', 'fmt-4', 'prt-16', 'Évaluation pratique', '2026-09-16', [16, 17, 17, 16, 16], 'Argumentaire technique convaincant.'),

  // ses-07
  makeEval('evl-026', 'ses-07', 'fmt-5', 'prt-04', 'Évaluation initiale', '2026-09-22', [11, 12, 13, 11, 11], 'Pratique empirique du suivi logistique.'),
  makeEval('evl-027', 'ses-07', 'fmt-5', 'prt-04', 'Évaluation finale', '2026-09-25', [17, 17, 16, 17, 17], 'Planification par jalons et registre des risques maîtrisés.'),
  makeEval('evl-028', 'ses-07', 'fmt-5', 'prt-30', 'Évaluation finale', '2026-09-25', [16, 16, 18, 16, 16], 'Excellente implication sur les ateliers terrain.'),

  // ses-08 & ses-09
  makeEval('evl-029', 'ses-08', 'fmt-9', 'prt-01', 'Évaluation finale', '2026-10-08', [18, 17, 17, 17, 18], 'Maîtrise de la ventilation des coûts.'),
  makeEval('evl-030', 'ses-08', 'fmt-9', 'prt-07', 'Évaluation finale', '2026-10-08', [18, 18, 18, 18, 17], 'Analyse fiscale précise.'),
  makeEval('evl-031', 'ses-09', 'fmt-1', 'prt-19', 'Évaluation initiale', '2026-10-19', [10, 10, 13, 11, 10], 'Découverte des tableaux de trésorerie.'),
  makeEval('evl-032', 'ses-09', 'fmt-1', 'prt-19', 'Évaluation finale', '2026-10-22', [16, 15, 17, 16, 15], 'Progression nette sur le suivi des charges.'),

  // ses-10
  makeEval('evl-033', 'ses-10', 'fmt-2', 'prt-32', 'Questionnaire', '2026-10-28', [17, 17, 18, 17, 16], 'Très bon niveau de compréhension des leviers d’acquisition.'),
  // Note: ses-11 has initial evaluations only, missing final evaluation -> triggers action item!
  makeEval('evl-034', 'ses-11', 'fmt-3', 'prt-23', 'Évaluation initiale', '2026-11-09', [11, 10, 13, 11, 10], 'Positionnement initial avant démarrage.'),
];

export const INITIAL_PARTICIPANT_SKILLS: ParticipantSkill[] = [
  { id: 'psk-01', participantId: 'prt-01', skillId: 'skl-1', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-07-09', trainerComment: 'Plan de trésorerie autonome et fiable.' },
  { id: 'psk-02', participantId: 'prt-01', skillId: 'skl-9', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-10-08', trainerComment: 'Calcul des coûts de revient maîtrisé.' },
  { id: 'psk-03', participantId: 'prt-02', skillId: 'skl-1', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-07-09', trainerComment: 'Bonne lecture de rentabilité.' },
  { id: 'psk-04', participantId: 'prt-02', skillId: 'skl-8', initialLevel: 3, currentLevel: 4, targetLevel: 5, evaluatedAt: '2026-09-08', trainerComment: 'Encadrement structuré, délégation à renforcer.' },
  { id: 'psk-05', participantId: 'prt-03', skillId: 'skl-2', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-07-22', trainerComment: 'Campagnes digitales structurées.' },
  { id: 'psk-06', participantId: 'prt-03', skillId: 'skl-3', initialLevel: 3, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-07-22', trainerComment: 'Rédaction professionnelle fluide.' },
  { id: 'psk-07', participantId: 'prt-04', skillId: 'skl-4', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-09-25', trainerComment: 'Suivi de jalons logistiques opérationnel.' },
  { id: 'psk-08', participantId: 'prt-05', skillId: 'skl-1', initialLevel: 2, currentLevel: 3, targetLevel: 4, evaluatedAt: '2026-07-09', trainerComment: 'Progression solide, pratique à poursuivre.' },
  { id: 'psk-09', participantId: 'prt-05', skillId: 'skl-9', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-10-08', trainerComment: 'Très bonne rigueur comptable.' },
  { id: 'psk-10', participantId: 'prt-07', skillId: 'skl-1', initialLevel: 3, currentLevel: 5, targetLevel: 5, evaluatedAt: '2026-07-09', trainerComment: 'Niveau expert atteint.' },
  { id: 'psk-11', participantId: 'prt-07', skillId: 'skl-9', initialLevel: 3, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-10-08', trainerComment: 'Analyse fiscale précise.' },
  { id: 'psk-12', participantId: 'prt-08', skillId: 'skl-6', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-08-07', trainerComment: 'Plan d’affaires prêt pour déploiement.' },
  { id: 'psk-13', participantId: 'prt-08', skillId: 'skl-2', initialLevel: 1, currentLevel: 3, targetLevel: 4, evaluatedAt: '2026-07-22', trainerComment: 'Premières campagnes e-commerce lancées.' },
  { id: 'psk-14', participantId: 'prt-09', skillId: 'skl-7', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-09-16', trainerComment: 'Excellente maîtrise de l’entretien B2B.' },
  { id: 'psk-15', participantId: 'prt-10', skillId: 'skl-5', initialLevel: 1, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-08-20', trainerComment: 'Autonomie complète sur tableurs avancés.' },
  { id: 'psk-16', participantId: 'prt-12', skillId: 'skl-6', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-08-07', trainerComment: 'Modèle économique validé.' },
  { id: 'psk-17', participantId: 'prt-13', skillId: 'skl-8', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-09-08', trainerComment: 'Animation d’équipe agile structurée.' },
  { id: 'psk-18', participantId: 'prt-14', skillId: 'skl-5', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-08-20', trainerComment: 'Maîtrise des outils collaboratifs RH.' },
  { id: 'psk-19', participantId: 'prt-16', skillId: 'skl-7', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-09-16', trainerComment: 'Bonne argumentation technique et prix.' },
  { id: 'psk-20', participantId: 'prt-19', skillId: 'skl-1', initialLevel: 1, currentLevel: 3, targetLevel: 4, evaluatedAt: '2026-10-22', trainerComment: 'En bonne voie sur le suivi budgétaire.' },
  { id: 'psk-21', participantId: 'prt-21', skillId: 'skl-9', initialLevel: 3, currentLevel: 4, targetLevel: 5, evaluatedAt: '2026-10-08', trainerComment: 'Maîtrise analytique confirmée.' },
  { id: 'psk-22', participantId: 'prt-28', skillId: 'skl-8', initialLevel: 3, currentLevel: 4, targetLevel: 5, evaluatedAt: '2026-09-08', trainerComment: 'Leadership affirmé sur l’équipe accueil.' },
  { id: 'psk-23', participantId: 'prt-30', skillId: 'skl-4', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-09-25', trainerComment: 'Suivi terrain très structuré.' },
  { id: 'psk-24', participantId: 'prt-32', skillId: 'skl-2', initialLevel: 2, currentLevel: 4, targetLevel: 4, evaluatedAt: '2026-10-28', trainerComment: 'Bonne maîtrise des campagnes locales.' },
];

export const INITIAL_DOCUMENTS: DocumentItem[] = [
  { id: 'doc-01', name: 'Guide pratique — Plan de trésorerie PME.pdf', type: 'Support de formation', category: 'Finance & Gestion', trainingId: 'fmt-1', sessionId: 'ses-01', addedAt: '2026-07-01', author: 'Hery ANDRIAMANANA', fileSize: '1,8 Mo', notes: 'Manuel complet distribué aux participants avec modèles de tableaux.' },
  { id: 'doc-02', name: 'Modèle prévisionnel trésorerie 12 mois.xlsx', type: 'Exercice', category: 'Finance & Gestion', trainingId: 'fmt-1', sessionId: 'ses-16', addedAt: '2026-11-18', author: 'Hery ANDRIAMANANA', fileSize: '420 Ko', notes: 'Fichier de travaux pratiques prêt pour la session de décembre.' },
  { id: 'doc-03', name: 'Stratégie acquisition digitale B2C & B2B.pptx', type: 'Présentation', category: 'Marketing & Vente', trainingId: 'fmt-2', sessionId: 'ses-14', addedAt: '2026-11-28', author: 'Miora RAKOTOMALALA', fileSize: '4,2 Mo', notes: 'Support de présentation mis à jour pour la cohorte en cours.' },
  { id: 'doc-04', name: 'Cahier d’exercices — Calendrier éditorial.docx', type: 'Exercice', category: 'Marketing & Vente', trainingId: 'fmt-2', sessionId: 'ses-02', addedAt: '2026-07-15', author: 'Miora RAKOTOMALALA', fileSize: '650 Ko' },
  { id: 'doc-05', name: 'Guide de formalisation juridique d’entreprise.pdf', type: 'Document pédagogique', category: 'Entrepreneuriat', trainingId: 'fmt-3', sessionId: 'ses-03', addedAt: '2026-07-29', author: 'Tahina RASOAMANANA', fileSize: '2,1 Mo' },
  { id: 'doc-06', name: 'Grille d’entretien de négociation B2B.pdf', type: 'Support de formation', category: 'Marketing & Vente', trainingId: 'fmt-4', sessionId: 'ses-06', addedAt: '2026-09-10', author: 'Vololona RAJAONAH', fileSize: '890 Ko' },
  { id: 'doc-07', name: 'Kit pilotage projet — Charte et registre risques.xlsx', type: 'Document pédagogique', category: 'Pilotage & Méthodes', trainingId: 'fmt-5', sessionId: 'ses-07', addedAt: '2026-09-18', author: 'Nantenaina RAVELOSON', fileSize: '740 Ko' },
  { id: 'doc-08', name: 'Recueil formules Excel et TCD professionnels.pdf', type: 'Support de formation', category: 'Outils & Numérique', trainingId: 'fmt-6', sessionId: 'ses-15', addedAt: '2026-11-29', author: 'Faly RANDRIANARISOA', fileSize: '1,4 Mo' },
  { id: 'doc-09', name: 'Attestation de suivi — Aina RAKOTOARISOA (FOR-FIN-01).pdf', type: 'Attestation', category: 'Finance & Gestion', trainingId: 'fmt-1', sessionId: 'ses-01', participantId: 'prt-01', addedAt: '2026-07-12', author: 'Claire RAZAFINDRAKOTO', fileSize: '310 Ko' },
  { id: 'doc-10', name: 'Attestation de suivi — Toky RANDRIAMAMPIANINA (FOR-MGT-08).pdf', type: 'Attestation', category: 'Management & Transversal', trainingId: 'fmt-8', sessionId: 'ses-05', participantId: 'prt-02', addedAt: '2026-09-11', author: 'Claire RAZAFINDRAKOTO', fileSize: '315 Ko' },
  { id: 'doc-11', name: 'Certificat de complétion — Nomena RAZAFIMAHATRATRA.pdf', type: 'Certificat', category: 'Finance & Gestion', trainingId: 'fmt-1', sessionId: 'ses-01', participantId: 'prt-07', addedAt: '2026-07-12', author: 'Claire RAZAFINDRAKOTO', fileSize: '340 Ko' },
  { id: 'doc-12', name: 'Rapport bilan T3 2026 — Activités de formation.pdf', type: 'Rapport', category: 'Pilotage & Méthodes', addedAt: '2026-10-05', author: 'Claire RAZAFINDRAKOTO', fileSize: '2,6 Mo', notes: 'Synthèse trimestrielle des sessions juillet à septembre 2026.' },
  { id: 'doc-13', name: 'Support comptabilité analytique et coûts de revient.pdf', type: 'Support de formation', category: 'Finance & Gestion', trainingId: 'fmt-9', sessionId: 'ses-08', addedAt: '2026-10-01', author: 'Hery ANDRIAMANANA', fileSize: '1,9 Mo' },
  { id: 'doc-14', name: 'Étude de cas — Chaîne logistique portuaire.pdf', type: 'Exercice', category: 'Opérations', trainingId: 'fmt-10', sessionId: 'ses-21', addedAt: '2026-12-01', author: 'Vololona RAJAONAH', fileSize: '1,1 Mo' },
];
