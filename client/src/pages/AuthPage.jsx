import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export function AuthPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || '/dashboard';

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'register') {
        await register({ name, email, password });
      } else {
        await login({ email, password });
      }
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const detailMsg = Array.isArray(err.details) && err.details[0]?.message;
      setError(detailMsg || err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex flex-col">
      <header className="h-[52px] border-b border-white/10 px-6 flex items-center justify-between">
        <Link
          to="/"
          className="font-display text-xl tracking-wider uppercase text-[#F5E027]"
        >
          OURSTORY STUDIO
        </Link>
        <Link
          to="/experience"
          className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#8E8C88] hover:text-[#F5F3EE] transition-colors"
        >
          View Demo Shell
        </Link>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-2">
        {/* Left Editorial Statement */}
        <section className="hidden lg:flex flex-col justify-between p-12 xl:p-16 border-r border-white/10 bg-[#0D0D0F]">
          <div className="space-y-4">
            <p className="font-ui text-[11px] uppercase tracking-[0.26em] text-[#8E8C88]">
              Editorial Film Platform
            </p>
            <h1 className="font-display text-6xl xl:text-7xl uppercase tracking-tight leading-[0.92] text-[#F5E027]">
              CRAFT HER
              <br />
              CHAPTERS.
            </h1>
            <p className="font-serif-editorial italic text-2xl text-[#F5F3EE]/85 max-w-md pt-2">
              Build bespoke cinematic stories with your own photographs, clips, music,
              and personal dedication.
            </p>
          </div>

          <div className="border-t border-white/10 pt-6 flex items-center justify-between text-xs text-[#8E8C88]">
            <span className="uppercase tracking-[0.2em]">1–10 Dynamic Chapters</span>
            <span className="uppercase tracking-[0.2em]">Zero-Login Recipient Link</span>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md space-y-8">
            <div className="flex items-center border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`pb-3 pr-6 font-ui text-xs uppercase tracking-[0.2em] border-b-2 transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'border-[#F5E027] text-[#F5E027]'
                    : 'border-transparent text-[#8E8C88] hover:text-[#F5F3EE]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`pb-3 px-6 font-ui text-xs uppercase tracking-[0.2em] border-b-2 transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'border-[#F5E027] text-[#F5E027]'
                    : 'border-transparent text-[#8E8C88] hover:text-[#F5F3EE]'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="space-y-1">
              <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#F5F3EE]">
                {mode === 'register' ? 'Begin your studio' : 'Welcome back'}
              </h2>
              <p className="font-ui text-xs text-[#8E8C88]">
                {mode === 'register'
                  ? 'Create a creator account to manage multiple romantic experiences.'
                  : 'Sign in with your creator credentials to open your studio.'}
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="border border-red-400/40 bg-red-950/30 px-4 py-3 text-xs text-red-200"
              >
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-5">
              {mode === 'register' ? (
                <label className="block space-y-1.5">
                  <span className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#8E8C88]">
                    Your Name
                  </span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-3 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                  />
                </label>
              ) : null}

              <label className="block space-y-1.5">
                <span className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#8E8C88]">
                  Email Address
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="creator@example.com"
                  className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-3 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="font-ui text-[10px] uppercase tracking-[0.2em] text-[#8E8C88]">
                  Password {mode === 'register' ? '(min 8 characters)' : ''}
                </span>
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0D0D0F] border border-white/15 px-3.5 py-3 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#F5E027]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#F5E027] text-[#080808] font-ui text-xs uppercase tracking-[0.22em] font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'register'
                    ? 'Create Creator Account'
                    : 'Enter Studio'}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AuthPage;
