export type ThemeMode = 'light' | 'dark' | 'system';

export type TrainingStatus = 'Planifiée' | 'Active' | 'Clôturée' | 'Archivée';
export type TrainingLevel = 'Initiation' | 'Intermédiaire' | 'Avancé' | 'Direction';

export interface Training {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  objectives: string[];
  targetAudience: string;
  level: TrainingLevel;
  durationHours: number;
  maxParticipants: number;
  prerequisites: string;
  leadTrainerId: string;
  status: TrainingStatus;
  costMGA: number;
  skillIds: string[];
  createdAt: string;
}

export type SessionStatus = 'Planifiée' | 'En cours' | 'Terminée' | 'Annulée';

export interface SessionHistoryItem {
  id: string;
  date: string;
  action: string;
  author: string;
}

export interface Session {
  id: string;
  code: string;
  trainingId: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  scheduleTime: string; // e.g., "08:30 - 16:30"
  durationHours: number;
  trainerId: string;
  location: string;
  maxCapacity: number;
  status: SessionStatus;
  agenda: string[];
  notes?: string;
  history: SessionHistoryItem[];
}

export type ParticipantStatus = 'Actif' | 'En formation' | 'Archivé';

export interface Participant {
  id: string;
  code: string;
  fullName: string;
  email: string;
  phone: string;
  organization: string;
  role: string;
  sector: string;
  location: string;
  registeredAt: string;
  status: ParticipantStatus;
}

export type TrainerStatus = 'Disponible' | 'En mission' | 'Indisponible' | 'Archivé';

export interface Trainer {
  id: string;
  code: string;
  fullName: string;
  email: string;
  phone: string;
  specialties: string[];
  skills: string[];
  bio: string;
  availability: string;
  status: TrainerStatus;
}

export type EnrollmentStatus =
  | 'En attente'
  | 'Confirmée'
  | "Sur liste d'attente"
  | 'Annulée'
  | 'Terminée';

export type EnrollmentMode = 'Directe' | 'Entreprise' | 'Institutionnelle' | 'En ligne';

export interface Enrollment {
  id: string;
  participantId: string;
  trainingId: string;
  sessionId: string;
  enrolledAt: string;
  status: EnrollmentStatus;
  mode: EnrollmentMode;
  comments?: string;
}

export type AttendanceStatus = 'Présent' | 'Absent' | 'Retard' | 'Excusé';

export interface AttendanceRecord {
  id: string;
  enrollmentId: string;
  sessionId: string;
  participantId: string;
  status: AttendanceStatus;
  arrivalTime?: string;
  comment?: string;
  updatedAt: string;
}

export type EvaluationType =
  | 'Évaluation initiale'
  | 'Évaluation finale'
  | 'Questionnaire'
  | 'Évaluation pratique'
  | 'Évaluation de satisfaction';

export interface EvaluationCriterionScore {
  criterion: string;
  score: number;    // e.g. 0-20
  maxScore: number; // default 20
}

export interface Evaluation {
  id: string;
  sessionId: string;
  trainingId: string;
  participantId: string;
  type: EvaluationType;
  date: string;
  criteriaScores: EvaluationCriterionScore[];
  totalScore: number; // percentage 0-100 calculated deterministically from criteriaScores
  comments: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  category: string;
  expectedLevel: number; // 1 to 5
  trainingIds: string[];
}

export interface ParticipantSkill {
  id: string;
  participantId: string;
  skillId: string;
  initialLevel: number; // 1 to 5
  currentLevel: number; // 1 to 5
  targetLevel: number;  // 1 to 5
  evaluatedAt: string;
  trainerComment: string;
}

export type DocumentType =
  | 'Support de formation'
  | 'Présentation'
  | 'Exercice'
  | 'Document pédagogique'
  | 'Attestation'
  | 'Certificat'
  | 'Rapport';

export interface DocumentItem {
  id: string;
  name: string;
  type: DocumentType;
  category: string;
  trainingId?: string;
  sessionId?: string;
  participantId?: string;
  addedAt: string;
  author: string;
  fileSize: string;
  notes?: string;
  isLocalDemoFile?: boolean;
}

export interface UserProfile {
  fullName: string;
  role: string;
  email: string;
  organization: string;
  location: string;
  avatarUrl: string;
}

export interface UserPreferences {
  defaultSessionCapacity: number;
  defaultEvaluationScale: number;
  organizationName: string;
  defaultCity: string;
  defaultCriteria: string[];
  compactTables: boolean;
}

export interface SkillTrackDatabase {
  trainings: Training[];
  sessions: Session[];
  participants: Participant[];
  trainers: Trainer[];
  enrollments: Enrollment[];
  attendance: AttendanceRecord[];
  evaluations: Evaluation[];
  skills: Skill[];
  participantSkills: ParticipantSkill[];
  documents: DocumentItem[];
  preferences: UserPreferences;
  userProfile: UserProfile;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'warning' | 'error' | 'info';
}
