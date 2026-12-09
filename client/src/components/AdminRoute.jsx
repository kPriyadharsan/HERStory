import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { isUserAdminAllowed } from '../services/adminService.js';

export function AdminRoute({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="font-display text-4xl tracking-wider text-[#F5E027] uppercase">HER</p>
          <p className="font-ui text-xs tracking-[0.25em] uppercase text-[#8E8C88]">
            Verifying administrator access...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!isUserAdminAllowed(user)) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-white/15 bg-[#0D0D0F] p-8 space-y-4 text-center">
          <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-red-400">
            403 · Restricted Access
          </p>
          <h1 className="font-display text-3xl uppercase tracking-wide text-[#F5E027]">
            Administrator Access Required
          </h1>
          <p className="font-ui text-xs text-[#8E8C88] leading-relaxed">
            Your account does not have administrator privileges for this configuration panel. Sign
            in with an administrator account to continue.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="px-4 py-2 border border-white/20 text-xs font-ui uppercase tracking-wider hover:border-white/40 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
