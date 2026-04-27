import React from 'react';
import { CHANNELS, CHANNEL_GROUPS } from '../../utils/channels';

interface Props {
  selected: Set<string>;
  onToggle: (key: string) => void;
}

export default function ChannelSelector({ selected, onToggle }: Props) {
  return (
    <div className="glass-card p-4 mb-6">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {CHANNEL_GROUPS.map((group) => {
          const channels = CHANNELS.filter((c) => c.group === group.id);
          return (
            <div key={group.id} className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-surface-500 uppercase tracking-[0.15em] mr-1">
                {group.label}
              </span>
              {channels.map((ch) => (
                <button
                  key={ch.key}
                  onClick={() => onToggle(ch.key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-all duration-200 ${
                    selected.has(ch.key)
                      ? 'border-transparent shadow-sm'
                      : 'border-surface-600/50 text-surface-500 hover:text-gray-300 hover:border-surface-500'
                  }`}
                  style={selected.has(ch.key) ? { backgroundColor: ch.color + '20', color: ch.color, borderColor: ch.color + '30' } : {}}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
