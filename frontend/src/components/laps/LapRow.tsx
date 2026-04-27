import React from 'react';
import type { Lap } from '../../types';
import LapTime from '../common/LapTime';
import Badge from '../common/Badge';

interface Props {
  lap: Lap;
  index: number;
  selected: boolean;
  onSelect: (id: number) => void;
  onClick: (id: number) => void;
  onDelete: (id: number) => void;
  deleting: boolean;
}

export default function LapRow({ lap, index, selected, onSelect, onClick, onDelete, deleting }: Props) {
  return (
    <tr
      className={`border-b border-surface-600/30 transition-all duration-200 cursor-pointer group ${
        selected
          ? 'bg-accent/5'
          : 'hover:bg-surface-700/40'
      }`}
      onClick={() => onClick(lap.id)}
    >
      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect(lap.id)}
          className="accent-accent w-3.5 h-3.5 rounded"
        />
      </td>
      <td className="py-3.5 px-4 text-surface-500 text-xs font-mono">{index + 1}</td>
      <td className="py-3.5 px-4 text-sm font-medium text-gray-300">Lap {lap.lap_number}</td>
      <td className="py-3.5 px-4">
        <LapTime ms={lap.lap_time_ms} />
      </td>
      <td className="py-3.5 px-4">
        <div className="flex gap-1.5">
          {lap.is_valid ? <Badge variant="valid">Valid</Badge> : <Badge variant="invalid">Invalid</Badge>}
          {lap.is_best === 1 && <Badge variant="best">Best</Badge>}
        </div>
      </td>
      <td className="py-3.5 px-4 text-xs text-surface-500 font-mono">
        {new Date(lap.date).toLocaleDateString()}
      </td>
      <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => { if (window.confirm(`Delete lap ${lap.lap_number}?`)) onDelete(lap.id); }}
          disabled={deleting}
          className="opacity-0 group-hover:opacity-100 text-surface-500 hover:text-accent-red transition-all text-sm px-2 py-1 rounded-lg hover:bg-accent-red/10"
          title="Delete lap"
        >
          {deleting ? '...' : '\u2715'}
        </button>
      </td>
    </tr>
  );
}
