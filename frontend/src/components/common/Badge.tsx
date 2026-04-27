import React from 'react';

type Variant = 'valid' | 'invalid' | 'best';

const styles: Record<Variant, string> = {
  valid: 'bg-accent-green/15 text-accent-green border border-accent-green/20',
  invalid: 'bg-accent-red/15 text-accent-red border border-accent-red/20',
  best: 'bg-accent-amber/15 text-accent-amber border border-accent-amber/20 shadow-glow-amber',
};

export default function Badge({ variant, children }: { variant: Variant; children: React.ReactNode }) {
  return (
    <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md ${styles[variant]}`}>
      {children}
    </span>
  );
}
