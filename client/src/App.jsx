import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './contexts/AppContext.jsx';
import { ConfigEngineTestPage } from './pages/ConfigEngineTestPage.jsx';
import { ExperienceShellPage } from './pages/ExperienceShellPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/experience" element={<ExperienceShellPage />} />
          <Route path="/engine-test" element={<ConfigEngineTestPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
