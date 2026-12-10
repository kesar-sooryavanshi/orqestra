import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './themes/ThemeProvider';
import { AppLayout } from './layouts/AppLayout';
import { OverviewPage } from './pages/OverviewPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { ModelArenaPage } from './pages/ModelArenaPage';
import { SettingsPage } from './pages/SettingsPage';
import { ModulePlaceholderPage } from './pages/ModulePlaceholderPage';
import { NAV_ITEMS } from './types/navigation';

export function AppRoutes() {
  const placeholders = NAV_ITEMS.filter(
    (item) =>
      item.path !== '/' &&
      item.path !== '/playground' &&
      item.path !== '/arena' &&
      item.path !== '/settings'
  );

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/playground" element={<PlaygroundPage />} />
        <Route path="/arena" element={<ModelArenaPage />} />
        {placeholders.map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={
              <ModulePlaceholderPage title={item.label} description={item.description} />
            }
          />
        ))}
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
