'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Leaf,
  Loader2,
  LogIn,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Truck,
  UserCheck,
  KeyRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { authClient } from '@/lib/auth-client';
import { useAuth } from '@/context/AuthContext';
import { clearCachedToken } from '@/lib/api';
import { getDashboardPathByRole } from '@/lib/utils';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  {
    role: 'Customer',
    email: 'customer@ecocycle.com',
    password: 'Customer@123456',
    icon: UserCheck,
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  {
    role: 'Operator',
    email: 'operator@ecocycle.com',
    password: 'Operator@123456',
    icon: Truck,
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  },
  {
    role: 'Admin',
    email: 'admin@ecocycle.com',
    password: 'Admin@123456',
    icon: ShieldCheck,
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(getDashboardPathByRole(user.role));
    }
  }, [user, isLoading, router]);

  const performSignIn = async (email: string, password: string) => {
    clearCachedToken();
    const { error } = await authClient.signIn.email({
      email,
      password,
    });

    if (error) {
      toast.error(error.message || 'Invalid email or password');
      return;
    }

    const loadedUser = await refreshUser();
    toast.success('Signed in successfully!');
    router.replace(getDashboardPathByRole(loadedUser?.role));
  };

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      await performSignIn(values.email, values.password);
    } catch (err) {
      toast.error((err as Error).message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (
    role: string,
    email: string,
    password: string,
    autoLogin = true
  ) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
    if (!autoLogin) {
      toast.info(`${role} credentials filled`);
      return;
    }

    setDemoLoadingRole(role);
    try {
      await performSignIn(email, password);
    } catch (err) {
      toast.error((err as Error).message || 'Demo login failed');
    } finally {
      setDemoLoadingRole(null);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
      await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${appUrl}/dashboard`,
      });
    } catch (err) {
      toast.error((err as Error).message || 'Google login failed');
      setGoogleLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-4 py-12 dark:from-slate-950 dark:via-slate-950 dark:to-emerald-950/30">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <Link href="/" className="mb-6 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
          <Leaf className="h-5 w-5" />
        </div>
        <span className="text-2xl font-bold text-slate-900 dark:text-white">
          Eco<span className="text-emerald-700 dark:text-emerald-400">Cycle</span>
        </span>
      </Link>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">Welcome Back</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to manage waste collection and recycling
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-3 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 py-2 pl-10 pr-10 text-sm text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || Boolean(demoLoadingRole)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium text-slate-400">OR</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.91 6.16-4.91z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.54-1.14 2.84-2.4 3.71l3.87 3c2.26-2.08 3.55-5.15 3.55-8.95z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              />
              <path
                fill="#34A853"
                d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.87-3c-1.08.72-2.45 1.16-4.06 1.16-2.86 0-5.29-2.31-6.16-4.91H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
            </svg>
          )}
          Continue with Google
        </button>

        {/* PizzaHub / Programming Hero Style Demo Credentials */}
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
              <KeyRound className="h-3.5 w-3.5" />
              Demo Credentials (1-Click Login)
            </span>
          </div>

          <div className="mt-3 space-y-2">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              const isBusy = demoLoadingRole === acc.role;
              return (
                <div
                  key={acc.role}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-emerald-200/80 bg-white p-2.5 shadow-2xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${acc.badgeClass}`}
                      >
                        <Icon className="h-3 w-3" />
                        {acc.role}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-mono text-[11px] text-slate-700">
                      {acc.email}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">
                      Pass: {acc.password}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={submitting || Boolean(demoLoadingRole)}
                      onClick={() =>
                        handleDemoLogin(acc.role, acc.email, acc.password, false)
                      }
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      disabled={submitting || Boolean(demoLoadingRole)}
                      onClick={() =>
                        handleDemoLogin(acc.role, acc.email, acc.password, true)
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                      Login
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link
            href="/register"
            className="font-semibold text-emerald-700 hover:underline"
          >
            Create Customer Account
          </Link>
        </p>
      </div>
    </div>
  );
}
