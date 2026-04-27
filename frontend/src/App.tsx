import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppShell from './components/layout/AppShell';
import HomePage from './pages/HomePage';
import LapListPage from './components/laps/LapListPage';
import TelemetryPage from './components/telemetry/TelemetryPage';
import ComparePage from './components/compare/ComparePage';
import LivePage from './components/live/LivePage';
import Login from './pages/Login';
import { supabase } from './lib/supabase';
import { IS_DEMO } from './lib/demo';
import type { Session } from '@supabase/supabase-js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function Routed() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="laps" element={<LapListPage />} />
            <Route path="laps/:id" element={<TelemetryPage />} />
            <Route path="compare" element={<ComparePage />} />
            <Route path="live" element={<LivePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!IS_DEMO);

  useEffect(() => {
    if (IS_DEMO) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (IS_DEMO) return <Routed />;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-telemetry-bg">
        <div className="font-mono text-[10px] tracking-[0.2em] text-telemetry-textDim">LOADING SESSION…</div>
      </div>
    );
  }
  if (!session) return <Login />;
  return <Routed />;
}

export default App;
