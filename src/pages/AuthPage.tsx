import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatAuthError, registerWithEmail, sendResetEmail, signInWithEmail } from '../lib/firebase.ts';
import { t } from '../lib/i18n.ts';

/**
 * Pure Customer Authentication screen.
 * Contains ZERO admin login links, ZERO role selectors, and ZERO references to internal portals.
 */
export function AuthPage({ mode }: { mode: 'login' | 'register' | 'forgot-password' }) {
  const { language, signInGoogle, navigate, firebaseUser, showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInGoogle();
      navigate({ page: 'account', section: 'overview' });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === 'forgot-password') {
        await sendResetEmail(email.trim());
        setResetSent(true);
        showToast('Password reset email requested.');
      } else if (mode === 'register') {
        await registerWithEmail(email.trim(), password, displayName);
        showToast('Account created successfully.');
        navigate({ page: 'account', section: 'overview' });
      } else {
        await signInWithEmail(email.trim(), password);
        showToast('Signed in successfully.');
        navigate({ page: 'account', section: 'overview' });
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (firebaseUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-5">
        <div className="liquid-glass rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            You are signed in
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{firebaseUser.email}</p>
          <button
            type="button"
            onClick={() => navigate({ page: 'account', section: 'overview' })}
            className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Open My Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="liquid-glass rounded-2xl p-8 space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {mode === 'register'
              ? 'Create Customer Account'
              : mode === 'forgot-password'
                ? 'Reset Password'
                : 'Sign in to BX MOBILE ZONE'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Track orders, manage saved addresses, wishlist, and support requests.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-200">
            {error}
          </div>
        )}

        {mode !== 'forgot-password' && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {busy ? 'Connecting...' : t(language, 'signInWithGoogle')}
            </button>
            <div className="relative text-center text-[11px] text-slate-400 uppercase tracking-wider">
              <span className="px-2 bg-transparent">or</span>
            </div>
          </>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {mode === 'register' && (
            <label className="block space-y-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Full Name</span>
              <input
                required
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-slate-900 dark:text-white"
              />
            </label>
          )}
          <label className="block space-y-1.5 text-sm">
            <span className="text-slate-700 dark:text-slate-300 font-medium">Email Address</span>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-slate-900 dark:text-white"
            />
          </label>
          {mode !== 'forgot-password' && (
            <label className="block space-y-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Password</span>
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-slate-900 dark:text-white"
              />
            </label>
          )}
          {resetSent && (
            <p className="text-xs text-blue-600 dark:text-cyan-300">
              If an account exists for that email, a reset link has been sent.
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-sm font-semibold cursor-pointer hover:opacity-90"
          >
            {mode === 'register'
              ? 'Create Account'
              : mode === 'forgot-password'
                ? 'Send Reset Link'
                : 'Sign In with Email'}
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
          <span>Your orders, wishlist, addresses, and account details remain private and encrypted in transit.</span>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          {mode !== 'login' ? (
            <button type="button" onClick={() => navigate({ page: 'login' })} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Back to Sign In
            </button>
          ) : (
            <button type="button" onClick={() => navigate({ page: 'register' })} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Create account
            </button>
          )}
          {mode !== 'forgot-password' && (
            <button type="button" onClick={() => navigate({ page: 'forgot-password' })} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Forgot password?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
