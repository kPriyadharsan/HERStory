import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AppProvider } from './contexts/AppContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { ConfigEngineTestPage } from './pages/ConfigEngineTestPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ExperienceShellPage } from './pages/ExperienceShellPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PreviewExperiencePage } from './pages/PreviewExperiencePage.jsx';
import { PublicExperiencePage } from './pages/PublicExperiencePage.jsx';
import { StudioPage } from './pages/StudioPage.jsx';

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/register" element={<AuthPage initialMode="register" />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/studio/:id"
              element={
                <ProtectedRoute>
                  <StudioPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/preview/:id"
              element={
                <ProtectedRoute>
                  <PreviewExperiencePage />
                </ProtectedRoute>
              }
            />
            <Route path="/e/:slug" element={<PublicExperiencePage />} />
            <Route path="/s/:slug" element={<PublicExperiencePage />} />
            <Route path="/experience" element={<ExperienceShellPage />} />
            <Route path="/engine-test" element={<ConfigEngineTestPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </AppProvider>
  );
}
