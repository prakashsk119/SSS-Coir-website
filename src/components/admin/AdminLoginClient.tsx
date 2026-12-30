'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Loader2, Lock } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { BrandMark } from '@/components/BrandMark';

export function AdminLoginClient({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!configured) {
      setError('Supabase environment variables are not configured yet.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authErr) throw authErr;
      router.push('/admin');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Sign-in failed. Check credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-forest-900 px-6 py-12 text-ivory">
      <div className="w-full max-w-md rounded-3xl border border-ivory/15 bg-ivory p-8 text-forest shadow-editorial-lg sm:p-10">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="h-12 w-12 text-forest" accentColor="#C4A46B" />
          <h1 className="mt-4 font-serif text-3xl font-medium text-forest">
            SSS Coir CMS
          </h1>
          <p className="mt-1.5 text-xs uppercase tracking-[0.22em] text-coconut-600">
            Authorized Admin Access
          </p>
        </div>

        {!configured && (
          <div className="mt-6 rounded-xl border border-gold/50 bg-gold/10 p-4 text-xs leading-relaxed text-forest/85">
            <p className="font-semibold text-forest">Supabase not yet connected</p>
            <p className="mt-1">
              Copy <code>.env.example</code> to <code>.env.local</code>, add your
              Supabase URL &amp; keys, and apply{' '}
              <code>supabase/migrations/001_initial_schema.sql</code> to enable live
              admin authentication and CMS editing.
            </p>
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSignIn} className="mt-7 space-y-5">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
              Admin Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="info@ssscoir.com"
              className="field-input mt-1.5"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest/75">
              Password
            </span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="field-input mt-1.5"
            />
          </label>
          <button
            type="submit"
            disabled={loading || !configured}
            className="btn-primary w-full justify-center py-3.5 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4 text-gold" />
            )}
            <span>{loading ? 'Signing in...' : 'Sign In to CMS'}</span>
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-forest/65 hover:text-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to public website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
