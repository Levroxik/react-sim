import { useState, useCallback } from 'react';
import { DEFAULT_CHANNELS } from '../utils/channels';

export function useChannelSelection() {
  const [selected, setSelected] = useState<Set<string>>(new Set(DEFAULT_CHANNELS));

  const toggle = useCallback((key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  return { selected, toggle };
}
