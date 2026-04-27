import React from 'react';
import { NavLink } from 'react-router-dom';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const SessionsIcon = (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
  </svg>
);

const CalendarIcon = (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const LiveIcon = (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <circle cx="12" cy="12" r="3" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 12a7 7 0 0114 0M2 12a10 10 0 0120 0" />
  </svg>
);

const CompareIcon = (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
  </svg>
);

const SetupIcon = (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const NAV_ITEMS: NavItem[] = [
  { to: '/laps', label: 'SESSIONS', icon: SessionsIcon },
  { to: '/laps?view=calendar', label: 'CALENDAR', icon: CalendarIcon },
  { to: '/live', label: 'LIVE', icon: LiveIcon },
  { to: '/compare', label: 'COMPARE', icon: CompareIcon },
  { to: '/', label: 'SETUP', icon: SetupIcon, end: true },
];

export default function Sidebar() {
  return (
    <aside className="w-14 bg-telemetry-surface border-r border-telemetry-border h-full flex flex-col flex-shrink-0">
      <nav className="flex flex-col">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to + item.label}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 py-3 border-l-2 transition-colors ${
                isActive
                  ? 'border-telemetry-cyan bg-[#0f1517] text-telemetry-cyan'
                  : 'border-transparent text-telemetry-textDim hover:text-telemetry-text hover:bg-[#0f0f0f]'
              }`
            }
          >
            <span className="flex-shrink-0">{item.icon}</span>
            <span className="text-[8px] font-semibold tracking-[0.1em] leading-none">
              {item.label}
            </span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
