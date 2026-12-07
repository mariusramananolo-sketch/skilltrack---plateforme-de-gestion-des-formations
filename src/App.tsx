/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/src/context/ThemeContext';
import { SkillTrackProvider } from '@/src/context/SkillTrackContext';
import { AppLayout } from '@/src/components/layout/AppLayout';
import { OverviewPage } from '@/src/pages/Overview/OverviewPage';
import { TrainingsPage } from '@/src/pages/Trainings/TrainingsPage';
import { TrainingDetailPage } from '@/src/pages/Trainings/TrainingDetailPage';
import { SessionsPage } from '@/src/pages/Sessions/SessionsPage';
import { SessionDetailPage } from '@/src/pages/Sessions/SessionDetailPage';
import { ParticipantsPage } from '@/src/pages/Participants/ParticipantsPage';
import { ParticipantDetailPage } from '@/src/pages/Participants/ParticipantDetailPage';
import { TrainersPage } from '@/src/pages/Trainers/TrainersPage';
import { TrainerDetailPage } from '@/src/pages/Trainers/TrainerDetailPage';
import { EnrollmentsPage } from '@/src/pages/Enrollments/EnrollmentsPage';
import { AttendancePage } from '@/src/pages/Attendance/AttendancePage';
import { EvaluationsPage } from '@/src/pages/Evaluations/EvaluationsPage';
import { SkillsPage } from '@/src/pages/Skills/SkillsPage';
import { ResultsPage } from '@/src/pages/Results/ResultsPage';
import { CalendarPage } from '@/src/pages/Calendar/CalendarPage';
import { DocumentsPage } from '@/src/pages/Documents/DocumentsPage';
import { ReportsPage } from '@/src/pages/Reports/ReportsPage';
import { SettingsPage } from '@/src/pages/Settings/SettingsPage';

export default function App() {
  return (
    <ThemeProvider>
      <SkillTrackProvider>
        <BrowserRouter>
          <AppLayout>
            <Routes>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/formations" element={<TrainingsPage />} />
              <Route path="/formations/:id" element={<TrainingDetailPage />} />
              <Route path="/sessions" element={<SessionsPage />} />
              <Route path="/sessions/:id" element={<SessionDetailPage />} />
              <Route path="/participants" element={<ParticipantsPage />} />
              <Route path="/participants/:id" element={<ParticipantDetailPage />} />
              <Route path="/formateurs" element={<TrainersPage />} />
              <Route path="/formateurs/:id" element={<TrainerDetailPage />} />
              <Route path="/inscriptions" element={<EnrollmentsPage />} />
              <Route path="/presences" element={<AttendancePage />} />
              <Route path="/evaluations" element={<EvaluationsPage />} />
              <Route path="/competences" element={<SkillsPage />} />
              <Route path="/resultats" element={<ResultsPage />} />
              <Route path="/calendrier" element={<CalendarPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/rapports" element={<ReportsPage />} />
              <Route path="/parametres" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </BrowserRouter>
      </SkillTrackProvider>
    </ThemeProvider>
  );
}
