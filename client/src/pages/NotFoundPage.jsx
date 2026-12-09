import { Link } from 'react-router-dom';
import { LayoutShell } from '../components/LayoutShell.jsx';

export function NotFoundPage() {
  return (
    <LayoutShell>
      <section className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full border border-[#F5F3EE]/12 bg-[#0D0D0F] p-8 space-y-5 text-center">
          <p className="text-xs uppercase tracking-[0.25em] text-[#8E8C88]">404</p>
          <h1 className="font-display text-4xl uppercase text-[#F5E027]">
            Scene Not Found
          </h1>
          <p className="font-serif-editorial italic text-xl text-[#F5F3EE]/85">
            The requested route is outside the current foundation scope.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="inline-block px-5 py-2.5 text-xs uppercase tracking-[0.18em] bg-[#F5E027] text-[#080808] font-medium"
            >
              Return Home
            </Link>
          </div>
        </div>
      </section>
    </LayoutShell>
  );
}

export default NotFoundPage;
