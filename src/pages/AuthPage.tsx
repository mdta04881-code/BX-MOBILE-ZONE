import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { sendResetEmail } from '../lib/firebase.ts';
import { t } from '../lib/i18n.ts';

export function AuthPage({ mode }: { mode: 'login' | 'register' | 'forgot-password' }) {
  const { language, signInGoogle, navigate, firebaseUser, resolvedRole, showToast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    try {
      const role = await signInGoogle();
      navigate({ page: 'dashboard', section: role });
    } catch {
      setError('Sign-in was cancelled or blocked by your browser popup settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await sendResetEmail(resetEmail.trim());
      setResetSent(true);
      showToast('Password reset email requested.');
    } catch {
      setError('Could not send reset email. Check the email address and ensure Email/Password auth is enabled in Firebase Console.');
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
            onClick={() => navigate({ page: 'dashboard', section: resolvedRole })}
            className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer transition-colors"
          >
            Open Dashboard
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
              ? 'Create your account'
              : mode === 'forgot-password'
                ? 'Reset Password'
                : 'Sign in to BX MOBILE ZONE'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            One unified account for orders, wishlist, provider tools, and authorized administration.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-200">
            {error}
          </div>
        )}

        {mode === 'forgot-password' ? (
          <form onSubmit={handleReset} className="space-y-4">
            <label className="block space-y-1.5 text-sm">
              <span className="text-slate-700 dark:text-slate-300 font-medium">Account Email</span>
              <input
                required
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>
            {resetSent && (
              <p className="text-xs text-blue-600 dark:text-cyan-300">
                If an email/password account exists, a reset link has been sent.
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              Send Reset Link
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {busy ? 'Connecting...' : t(language, 'signInWithGoogle')}
            </button>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-4 text-xs text-slate-600 dark:text-slate-400 space-y-2 leading-relaxed">
              <div className="flex items-center gap-2 text-slate-900 dark:text-slate-200 font-medium">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0" />
                <span>Verified Account Protection</span>
              </div>
              <p>
                New Google Sign-In accounts always start as{' '}
                <strong className="text-slate-900 dark:text-slate-200">Customer</strong>. Provider
                and Super Admin privileges are never granted automatically on sign-in and require
                server-verified database authorization.
              </p>
              <p className="text-slate-500 dark:text-slate-500">
                To add Email/Password login as an additional method, enable Email/Password inside
                the Firebase Console Authentication settings.
              </p>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          {mode !== 'login' && (
            <button
              type="button"
              onClick={() => navigate({ page: 'login' })}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => navigate({ page: 'register' })}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Create account
            </button>
          )}
          {mode !== 'forgot-password' && (
            <button
              type="button"
              onClick={() => navigate({ page: 'forgot-password' })}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Forgot password?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
