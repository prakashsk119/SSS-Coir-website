'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { BrandMark } from '@/components/BrandMark';

export function AdminLoginClient({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!configured) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === 'reset') {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          email,
          { redirectTo: `${window.location.origin}/admin/login` }
        );
        if (resetErr) throw resetErr;
        setInfo('Password reset link sent if an authorized account exists for this email.');
      } else {
        const { error: authErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authErr) throw authErr;
        router.push('/admin');
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Check credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-obsidian px-6 py-12 text-ivory">
      <div className="w-full max-w-md rounded-3xl border border-gold/25 bg-emerald-deep/70 p-8 shadow-luxury-dark backdrop-blur-xl sm:p-10">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="h-12 w-12 text-ivory" accentColor="#D4B478" />
          <h1 className="mt-4 font-serif text-3xl font-light text-ivory">
            SSS Coir Admin
          </h1>
          <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
            Authorized Personnel Only · No Public Sign-Up
          </p>
        </div>

        {!configured && (
          <div className="mt-6 rounded-xl border border-gold/40 bg-obsidian/70 p-4 text-xs leading-relaxed text-sage">
            <p className="font-semibold text-gold">Supabase Not Connected</p>
            <p className="mt-1">
              Configure <code className="text-ivory">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
              <code className="text-ivory">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{' '}
              <code className="text-ivory">SUPABASE_SERVICE_ROLE_KEY</code> in{' '}
              <code className="text-ivory">.env.local</code>, then run migrations{' '}
              <code className="text-ivory">001</code> and{' '}
              <code className="text-ivory">002</code>.
            </p>
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-950/60 px-4 py-3 text-xs text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-gold/40 bg-obsidian/60 px-4 py-3 text-xs text-gold">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{info}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              Admin Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="info@ssscoir.com"
              className="mt-1.5 w-full rounded-xl border border-ivory/20 bg-obsidian/80 px-4 py-3 text-sm text-ivory placeholder:text-sage/45 focus:border-gold focus:outline-none"
            />
          </label>
          {mode === 'login' && (
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                Password
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-ivory/20 bg-obsidian/80 px-4 py-3 text-sm text-ivory placeholder:text-sage/45 focus:border-gold focus:outline-none"
              />
            </label>
          )}
          <button
            type="submit"
            disabled={loading || !configured}
            className="btn-gold w-full justify-center py-3.5 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>
              {loading
                ? 'Processing...'
                : mode === 'reset'
                ? 'Send Password Reset Link'
                : 'Sign In Securely'}
            </span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-sage">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'reset' : 'login');
              setError(null);
              setInfo(null);
            }}
            className="hover:text-gold transition-colors"
          >
            {mode === 'login' ? 'Forgot password?' : 'Back to sign in'}
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1 hover:text-gold transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
