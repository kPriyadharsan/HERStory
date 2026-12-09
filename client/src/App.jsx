import { Component, lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminRoute } from './components/AdminRoute.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AppProvider } from './contexts/AppContext.jsx';
import { AuthProvider } from './contexts/AuthContext.jsx';

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering failure.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-white/15 bg-[#0D0D0F] p-8 space-y-4 text-center">
            <p className="font-display text-3xl uppercase text-[#F5E027]">Render Recovery</p>
            <p className="font-ui text-xs text-red-300">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[#F5E027] text-[#080808] font-ui text-xs uppercase tracking-wider font-semibold cursor-pointer"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const StudioPage = lazy(() => import('./pages/StudioPage.jsx'));
const AdminConfigPage = lazy(() => import('./pages/AdminConfigPage.jsx'));
const PreviewExperiencePage = lazy(() => import('./pages/PreviewExperiencePage.jsx'));
const PublicExperiencePage = lazy(() => import('./pages/PublicExperiencePage.jsx'));
const ExperienceShellPage = lazy(() => import('./pages/ExperienceShellPage.jsx'));
const ConfigEngineTestPage = lazy(() => import('./pages/ConfigEngineTestPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center">
      <div className="text-center space-y-2">
        <p className="font-display text-3xl uppercase tracking-wider text-[#F5E027]">
          OURSTORY
        </p>
        <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#8E8C88]">
          Loading Scene...
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppErrorBoundary>
            <Suspense fallback={<RouteLoadingFallback />}>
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
                path="/admin/config"
                element={
                  <AdminRoute>
                    <AdminConfigPage />
                  </AdminRoute>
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
          </Suspense>
          </AppErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </AppProvider>
  );
}
