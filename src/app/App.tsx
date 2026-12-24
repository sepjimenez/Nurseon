import { LegalPage } from '../features/landing/LegalPage';
import { lazy, Suspense } from 'react';
import { createBrowserRouter, createRoutesFromElements, RouterProvider, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AppLayout } from '../layouts/AppLayout';
import { ROUTES } from '../Components/navigation/navConfig';
import { Loading } from '../Components/ui/Feedback';
import { LandingPage, FeaturesPage, AboutPage, FAQPage } from '../features/landing/LandingPage';
import { AuthPage } from '../features/auth/pages/AuthPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';

const tools = [
  [ROUTES.documents, lazy(() => import('../features/documents/DocumentsPage'))],
  [ROUTES.smartNotes, lazy(() => import('../features/notes/NotesPage'))],
  [ROUTES.quiz, lazy(() => import('../features/quiz/QuizPage'))],
  [ROUTES.caseStudies, lazy(() => import('../features/cases/CasesPage'))],
  [ROUTES.mockBoardExam, lazy(() => import('../features/exam/ExamPage'))],
  [ROUTES.nurseonAi, lazy(() => import('../features/tutor/TutorPage'))],
  [ROUTES.profile, lazy(() => import('../features/profile/ProfilePage'))],
  [ROUTES.nursingCarePlan, lazy(() => import('../features/care-plans/CarePlansPage'))],
  [ROUTES.laboratoryValues, lazy(() => import('../features/laboratory/LaboratoryPage'))],
  [ROUTES.dosageCalculator, lazy(() => import('../features/dosage/DosagePage'))],
  [ROUTES.anatomyLab, lazy(() => import('../features/anatomy/AnatomyPage'))],
  [ROUTES.surgicalSkills, lazy(() => import('../features/surgical/SurgicalSkillsPage'))],
] as const;
const router = createBrowserRouter(createRoutesFromElements(<>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} /><Route path="/privacy-policy" element={<LegalPage kind="privacy"/>}/><Route path="/terms-of-service" element={<LegalPage kind="terms"/>}/><Route path="/features" element={<FeaturesPage />} /><Route path="/about" element={<AboutPage />} /><Route path="/faq" element={<FAQPage />} />
          <Route path={ROUTES.login} element={<AuthPage key="login" mode="login" />} />
          <Route path={ROUTES.register} element={<AuthPage key="register" mode="register" />} />
        </Route>
        <Route element={<AppLayout />}>
          {[ROUTES.dashboard, ROUTES.insights, ROUTES.progress].map((path) => (
            <Route key={path} path={path} element={<DashboardPage />} />
          ))}
          {tools.map(([path, Screen]) => (
            <Route
              key={path}
              path={path}
              element={
                <Suspense fallback={<Loading>Loading page…</Loading>}>
                  <Screen />
                </Suspense>
              }
            />
          ))}
        </Route>
        <Route path="/auth/login" element={<Navigate to={ROUTES.login} replace />} />
        <Route path="/auth/register" element={<Navigate to={ROUTES.register} replace />} />
        <Route path="/home" element={<Navigate to={ROUTES.dashboard} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </>));
export function App() { return <RouterProvider router={router} />; }
