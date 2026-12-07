import { SkillTrackDatabase, ThemeMode } from '@/src/types';
import { createInitialDatabase } from '@/src/data/mock';

const DB_STORAGE_KEY = 'skilltrack_db_v1';
const THEME_STORAGE_KEY = 'skilltrack_theme_v1';

export function loadDatabase(): SkillTrackDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDatabase();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<SkillTrackDatabase>;
    const fallback = createInitialDatabase();
    return {
      trainings: parsed.trainings ?? fallback.trainings,
      sessions: parsed.sessions ?? fallback.sessions,
      participants: parsed.participants ?? fallback.participants,
      trainers: parsed.trainers ?? fallback.trainers,
      enrollments: parsed.enrollments ?? fallback.enrollments,
      attendance: parsed.attendance ?? fallback.attendance,
      evaluations: parsed.evaluations ?? fallback.evaluations,
      skills: parsed.skills ?? fallback.skills,
      participantSkills: parsed.participantSkills ?? fallback.participantSkills,
      documents: parsed.documents ?? fallback.documents,
      preferences: parsed.preferences ?? fallback.preferences,
      userProfile: {
        ...fallback.userProfile,
        ...(parsed.userProfile ?? {}),
        avatarUrl: parsed.userProfile?.avatarUrl || fallback.userProfile.avatarUrl,
      },
    };
  } catch {
    return createInitialDatabase();
  }
}

export function saveDatabase(db: SkillTrackDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetDatabaseStorage(): SkillTrackDatabase {
  const initial = createInitialDatabase();
  saveDatabase(initial);
  return initial;
}

export function loadThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'light';
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}
