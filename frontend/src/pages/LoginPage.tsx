import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import type { AuthResponse, AuthUser } from '../types/auth';

interface LoginPageProps {
  onBackHome: () => void;
  onSwitchToRegister: () => void;
  onAuthSuccess: (user: AuthUser, token: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onBackHome,
  onSwitchToRegister,
  onAuthSuccess,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim() || !password) {
      setError('Please enter your email or username and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      const data = (await res.json()) as Partial<AuthResponse> & {
        error?: string;
      };

      if (!res.ok || !data.user || !data.token) {
        setError(data.error ?? 'Invalid credentials.');
        return;
      }

      onAuthSuccess(data.user, data.token);
    } catch {
      setError(
        'Cannot reach the authentication server. Make sure the Bun backend is running on port 3001.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      badge="WELCOME BACK"
      headline="Pick up right where your schedule left off."
      subtitle="Sign in to view your unified timeline across work projects, college classes, meetings, and personal goals."
      onBackHome={onBackHome}
    >
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#171412]">
          Sign in to Cadence
        </h2>
        <p className="mt-1.5 text-sm text-[#635B52]">
          Enter your credentials to access your account.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] px-3.5 py-3 text-xs font-medium text-[#B83B20]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-identifier"
              className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]"
            >
              Email or Username
            </label>
            <input
              id="login-identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="username or email@example.com"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 text-sm text-[#171412] placeholder:text-[#A39A8E] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/20"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]"
              >
                Password
              </label>
            </div>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 pr-11 text-sm text-[#171412] placeholder:text-[#A39A8E] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8C8275] transition-colors hover:text-[#171412]"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#E85D3F] px-5 py-3.5 text-sm font-semibold text-[#FFFDF9] shadow-lg shadow-[#E85D3F]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D44A2C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-[#EFE9DE] pt-5 text-center text-sm text-[#635B52]">
          Don&apos;t have an account yet?{' '}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-semibold text-[#E85D3F] transition-colors hover:text-[#B83B20]"
          >
            Create an account
          </button>
        </div>
      </div>
    </AuthLayout>
  );
};
