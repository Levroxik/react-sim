import React from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import StatusBar from './StatusBar';

export default function AppShell() {
  return (
    <div className="h-screen flex flex-col bg-telemetry-bg text-telemetry-text font-sans">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-hidden flex flex-col">
          <Outlet />
        </main>
      </div>
      <StatusBar />
    </div>
  );
}
