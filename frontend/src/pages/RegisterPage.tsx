import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { CustomSelect } from '../components/ui/CustomPickers';
import type { AuthResponse, AuthUser } from '../types/auth';

interface RegisterPageProps {
  onBackHome: () => void;
  onSwitchToLogin: () => void;
  onAuthSuccess: (user: AuthUser, token: string) => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  onBackHome,
  onSwitchToLogin,
  onAuthSuccess,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [deptOptions, setDeptOptions] = useState<string[]>([
    'Computer Science',
    'Electronics & Comm',
    'Mechanical Eng',
    'Civil Eng',
    'Business & Mgmt',
    'Sciences & Humanities',
  ]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/departments/public')
      .then(async (r) => {
        if (!r.ok) return;
        const d = (await r.json()) as {
          departments?: Array<{ name: string }>;
        };
        if (d.departments && d.departments.length > 0) {
          const names = d.departments.map((x) => x.name);
          setDeptOptions(names);
          setDepartment((prev) => (names.includes(prev) ? prev : names[0]));
        }
      })
      .catch(() => {
        // fallback to default list
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          department,
          password,
        }),
      });

      const data = (await res.json()) as Partial<AuthResponse> & {
        error?: string;
      };

      if (!res.ok || !data.user || !data.token) {
        setError(data.error ?? 'Could not create your account.');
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
      badge="GET STARTED FREE"
      headline="Compose your week in one calm space."
      subtitle="Create your Cadence account to unify work tasks, college schedules, meetings, and Google Calendar in seconds."
      onBackHome={onBackHome}
    >
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#171412]">
          Create your account
        </h2>
        <p className="mt-1.5 text-sm text-[#635B52]">
          Free for students, builders, and solo planners.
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
              htmlFor="reg-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]"
            >
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Chen"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 text-sm text-[#171412] placeholder:text-[#A39A8E] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/20"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]"
            >
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@university.edu"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 text-sm text-[#171412] placeholder:text-[#A39A8E] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
              Department
            </label>
            <CustomSelect
              value={department}
              options={deptOptions.map((d) => ({ value: d, label: d }))}
              onChange={setDepartment}
              className="mt-1.5 w-full"
            />
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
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

          <div>
            <label
              htmlFor="reg-confirm"
              className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]"
            >
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="mt-1.5 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] px-4 py-3 text-sm text-[#171412] placeholder:text-[#A39A8E] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#171412] px-5 py-3.5 text-sm font-semibold text-[#FFFDF9] shadow-lg shadow-[#171412]/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2C2622] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create Account
                <ArrowRight className="h-4 w-4 text-[#E85D3F] transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-[#EFE9DE] pt-5 text-center text-sm text-[#635B52]">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="font-semibold text-[#E85D3F] transition-colors hover:text-[#B83B20]"
          >
            Sign in
          </button>
        </div>
      </div>
    </AuthLayout>
  );
};
