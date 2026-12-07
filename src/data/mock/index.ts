import { SkillTrackDatabase } from '@/src/types';
import { INITIAL_TRAINERS } from './trainers';
import { INITIAL_SKILLS } from './skills';
import { INITIAL_TRAININGS } from './trainings';
import { INITIAL_PARTICIPANTS } from './participants';
import { INITIAL_SESSIONS } from './sessions';
import {
  INITIAL_ATTENDANCE,
  INITIAL_DOCUMENTS,
  INITIAL_ENROLLMENTS,
  INITIAL_EVALUATIONS,
  INITIAL_PARTICIPANT_SKILLS,
} from './operations';

export const CLAIRE_AVATAR_URL = '/src/assets/images/claire_avatar_profile_1796422532592.jpg';

export function createInitialDatabase(): SkillTrackDatabase {
  return {
    trainings: INITIAL_TRAININGS,
    sessions: INITIAL_SESSIONS,
    participants: INITIAL_PARTICIPANTS,
    trainers: INITIAL_TRAINERS,
    enrollments: INITIAL_ENROLLMENTS,
    attendance: INITIAL_ATTENDANCE,
    evaluations: INITIAL_EVALUATIONS,
    skills: INITIAL_SKILLS,
    participantSkills: INITIAL_PARTICIPANT_SKILLS,
    documents: INITIAL_DOCUMENTS,
    preferences: {
      defaultSessionCapacity: 14,
      defaultEvaluationScale: 20,
      organizationName: 'Centre SkillTrack Madagascar',
      defaultCity: 'Antananarivo',
      defaultCriteria: [
        'Compréhension',
        'Application pratique',
        'Participation',
        'Autonomie',
        'Maîtrise des notions',
      ],
      compactTables: false,
    },
    userProfile: {
      fullName: 'Claire RAZAFINDRAKOTO',
      role: 'Responsable formation',
      email: 'claire.razafindrakoto@skilltrack-demo.mg',
      organization: 'Centre SkillTrack Madagascar',
      location: 'Antananarivo',
      avatarUrl: CLAIRE_AVATAR_URL,
    },
  };
}
