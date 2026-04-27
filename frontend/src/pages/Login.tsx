import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

const DEMO_EMAIL = 'demo@apex-telemetry.local';
const DEMO_PASSWORD = 'demo-driver-2026';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const fn = mode === 'signin'
      ? supabase.auth.signInWithPassword({ email, password })
      : supabase.auth.signUp({ email, password });
    const { error } = await fn;
    setBusy(false);
    if (error) setErr(error.message);
  }

  async function loginDemo() {
    setBusy(true);
    setErr(null);

    // 1) Try anonymous sign-in (no email confirmation needed)
    const anon = await supabase.auth.signInAnonymously();
    if (!anon.error) {
      setBusy(false);
      return;
    }
    // eslint-disable-next-line no-console
    console.warn('Anonymous sign-in failed:', anon.error.message);

    // 2) Fallback: try fixed demo credentials
    const signIn = await supabase.auth.signInWithPassword({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
    if (!signIn.error) {
      setBusy(false);
      return;
    }

    // 3) Last resort: sign-up + retry
    const signUp = await supabase.auth.signUp({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
    if (signUp.error) {
      setErr(`Demo login failed: ${anon.error.message} / ${signUp.error.message}`);
      setBusy(false);
      return;
    }
    if (signUp.data.session) {
      // Sign-up returned a session directly — we're in.
      setBusy(false);
      return;
    }
    const retry = await supabase.auth.signInWithPassword({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
    if (retry.error) {
      setErr(
        `Demo blocked. Enable Anonymous Sign-Ins in Supabase → Auth → Providers, ` +
        `or disable Email Confirmation. (${retry.error.message})`
      );
    }
    setBusy(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-telemetry-bg text-telemetry-text font-sans">
      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="mb-6 text-center">
          <div className="font-mono text-sm tracking-[0.25em] text-telemetry-text font-semibold">
            APEX·TELEMETRY
          </div>
          <div className="font-mono text-[9px] tracking-[0.2em] text-telemetry-textTertiary mt-1">
            v0.1 · ASSETTO CORSA
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="bg-telemetry-surface border border-telemetry-border p-5 space-y-4"
        >
          <div className="font-mono text-[10px] tracking-[0.2em] text-telemetry-textTertiary uppercase pb-2 border-b border-telemetry-borderDim">
            {mode === 'signin' ? 'SIGN IN' : 'CREATE ACCOUNT'}
          </div>

          <button
            type="button"
            onClick={loginDemo}
            disabled={busy}
            className="w-full py-2 bg-telemetry-cyan text-telemetry-bg font-mono text-[11px] tracking-[0.15em] uppercase hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {busy ? '...' : '▶ ENTER AS DEMO USER'}
          </button>

          <div className="flex items-center gap-2 text-telemetry-textTertiary font-mono text-[9px] tracking-[0.15em]">
            <div className="flex-1 h-px bg-telemetry-borderDim" />
            <span>OR</span>
            <div className="flex-1 h-px bg-telemetry-borderDim" />
          </div>

          <div>
            <label className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">EMAIL</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full mt-1 px-2 py-1.5 bg-telemetry-bg border border-telemetry-border focus:border-telemetry-cyan outline-none font-mono text-xs text-telemetry-text"
              required
            />
          </div>

          <div>
            <label className="font-mono text-[9px] tracking-[0.15em] text-telemetry-textTertiary uppercase">PASSWORD</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full mt-1 px-2 py-1.5 bg-telemetry-bg border border-telemetry-border focus:border-telemetry-cyan outline-none font-mono text-xs text-telemetry-text"
              required
              minLength={6}
            />
          </div>

          {err && (
            <div className="font-mono text-[10px] text-telemetry-red border border-telemetry-red/40 bg-telemetry-red/5 px-2 py-1.5">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2 border border-telemetry-border text-telemetry-text hover:border-telemetry-cyan hover:text-telemetry-cyan font-mono text-[11px] tracking-[0.15em] uppercase disabled:opacity-50 transition-colors"
          >
            {busy ? '...' : mode === 'signin' ? 'SIGN IN' : 'CREATE ACCOUNT'}
          </button>

          <button
            type="button"
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setErr(null); }}
            className="w-full font-mono text-[10px] tracking-[0.1em] text-telemetry-textTertiary hover:text-telemetry-text uppercase"
          >
            {mode === 'signin' ? "Don't have an account? Sign up" : 'Have an account? Sign in'}
          </button>
        </form>

        <div className="mt-3 font-mono text-[9px] text-telemetry-textTertiary tracking-[0.1em] text-center">
          DEMO: {DEMO_EMAIL}
        </div>
      </div>
    </div>
  );
}
