import React, { useEffect, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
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
  const [designation, setDesignation] = useState('Faculty');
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
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const otpInputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!otpStep) return;
    const timer = window.setInterval(() => {
      setOtpSecondsLeft((s) => (s > 0 ? s - 1 : 0));
      setResendCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpStep]);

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
          designation,
          password,
        }),
      });

      const data = (await res.json()) as Partial<AuthResponse> & {
        otpRequired?: boolean;
        expiresInSeconds?: number;
        cooldownSeconds?: number;
        pendingVerification?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? 'Could not create your account.');
        return;
      }

      if (data.otpRequired) {
        setOtpStep(true);
        setOtp('');
        setOtpSecondsLeft(data.expiresInSeconds ?? 600);
        setResendCooldown(data.cooldownSeconds ?? 30);
        setOtpNotice(
          data.message ?? `We sent a 6-digit OTP to ${email.trim()}.`
        );
        return;
      }

      if (data.pendingVerification) {
        setPendingNotice(
          data.message ??
            'Account created! Mgmt or your Department HOD will verify your account and assign your role before you can sign in.'
        );
        return;
      }

      if (!data.user || !data.token) {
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

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
      });
      const data = (await res.json()) as {
        pendingVerification?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? 'Invalid or expired OTP.');
        return;
      }
      setOtpStep(false);
      setPendingNotice(
        data.message ??
          'Email verified! Mgmt or your Department HOD will verify your account and assign your role before you can sign in.'
      );
    } catch {
      setError('Cannot reach the authentication server.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as {
        expiresInSeconds?: number;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        if (data.retryAfterSeconds) setResendCooldown(data.retryAfterSeconds);
        setError(data.error ?? 'Unable to resend OTP.');
        return;
      }
      setOtp('');
      setOtpSecondsLeft(data.expiresInSeconds ?? 600);
      setResendCooldown(data.cooldownSeconds ?? 30);
      setOtpNotice(data.message ?? `A new OTP has been sent to ${email.trim()}.`);
    } catch {
      setError('Cannot reach the authentication server.');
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
          Register with your email, verify via OTP, and await department approval.
        </p>

        {/* 3-Step Registration Progress */}
        <div className="mt-4 grid grid-cols-3 gap-1.5 font-mono text-[10px] font-semibold">
          <div
            className={`rounded-lg border px-2 py-1.5 text-center ${
              !otpStep && !pendingNotice
                ? 'border-[#171412] bg-[#171412] text-white'
                : 'border-[#CBE2D8] bg-[#E9F3EF] text-[#1F5444]'
            }`}
          >
            1. Details
          </div>
          <div
            className={`rounded-lg border px-2 py-1.5 text-center ${
              otpStep && !pendingNotice
                ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                : pendingNotice
                ? 'border-[#CBE2D8] bg-[#E9F3EF] text-[#1F5444]'
                : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#8C8275]'
            }`}
          >
            2. Email OTP
          </div>
          <div
            className={`rounded-lg border px-2 py-1.5 text-center ${
              pendingNotice
                ? 'border-[#2A6F5B] bg-[#2A6F5B] text-white'
                : 'border-[#E4DDD0] bg-[#FAF7F2] text-[#8C8275]'
            }`}
          >
            3. Approval
          </div>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F3D2C9] bg-[#FCEEE9] px-3.5 py-3 text-xs font-medium text-[#B83B20]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {pendingNotice && (
          <div className="mt-5 space-y-3 rounded-2xl border border-[#CBE2D8] bg-[#E9F3EF] p-4 text-xs text-[#1F5444]">
            <div className="flex items-start gap-2.5 font-medium">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{pendingNotice}</span>
            </div>
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="w-full rounded-xl bg-[#171412] py-2 font-semibold text-white hover:bg-[#2C2622]"
            >
              Go to Sign In
            </button>
          </div>
        )}

        {otpStep && !pendingNotice ? (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div className="rounded-xl border border-[#D4DFEE] bg-[#EBF0FA] px-3.5 py-3 text-xs text-[#1E4193]">
              <p className="font-semibold">
                {otpNotice ?? `Enter the 6-digit OTP sent to ${email.trim()}`}
              </p>
              <p className="mt-1 font-mono text-[11px]">
                {otpSecondsLeft > 0
                  ? `Expires in ${String(Math.floor(otpSecondsLeft / 60)).padStart(
                      2,
                      '0'
                    )}:${String(otpSecondsLeft % 60).padStart(2, '0')}`
                  : 'OTP expired — please resend a new code.'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
                6-Digit Email OTP
              </label>
              <div
                className="mt-2 grid grid-cols-6 gap-2"
                onPaste={(e) => {
                  const pasted = e.clipboardData
                    .getData('text')
                    .replace(/\D/g, '')
                    .slice(0, 6);
                  if (!pasted) return;
                  e.preventDefault();
                  setOtp(pasted);
                  const focusIdx = Math.min(pasted.length, 5);
                  otpInputsRef.current[focusIdx]?.focus();
                }}
              >
                {Array.from({ length: 6 }, (_, idx) => {
                  const digit = otp[idx] ?? '';
                  return (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpInputsRef.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(-1);
                        const chars = otp.split('');
                        while (chars.length < 6) chars.push('');
                        chars[idx] = val;
                        const nextOtp = chars.join('').slice(0, 6);
                        setOtp(nextOtp);
                        if (val && idx < 5) {
                          otpInputsRef.current[idx + 1]?.focus();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !digit && idx > 0) {
                          otpInputsRef.current[idx - 1]?.focus();
                        }
                      }}
                      aria-label={`OTP digit ${idx + 1}`}
                      className="h-12 w-full rounded-xl border border-[#E4DDD0] bg-[#FAF7F2] text-center font-mono text-lg font-bold text-[#171412] focus:border-[#E85D3F] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#E85D3F]/20"
                    />
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E85D3F] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D44A2C] disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Verify Email &amp; Complete Registration
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                disabled={resendCooldown > 0 || loading}
                onClick={handleResendOtp}
                className="font-semibold text-[#E85D3F] hover:underline disabled:text-[#8C8275] disabled:no-underline"
              >
                {resendCooldown > 0
                  ? `Resend OTP (${resendCooldown}s)`
                  : 'Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setOtp('');
                  setError(null);
                }}
                className="font-medium text-[#635B52] hover:text-[#171412]"
              >
                Edit registration details
              </button>
            </div>
          </form>
        ) : !pendingNotice ? (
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#635B52]">
                Designation
              </label>
              <CustomSelect
                value={designation}
                options={[
                  { value: 'Faculty', label: 'Faculty' },
                  { value: 'Staff', label: 'Staff' },
                  { value: 'Coordinator', label: 'Coordinator' },
                  { value: 'HOD', label: 'HOD' },
                  { value: 'Student', label: 'Student' },
                ]}
                onChange={setDesignation}
                className="mt-1.5 w-full"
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
                align="right"
                className="mt-1.5 w-full"
              />
            </div>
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
                Sending OTP...
              </>
            ) : (
              <>
                Send Verification OTP
                <ArrowRight className="h-4 w-4 text-[#E85D3F] transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>
        ) : null}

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
