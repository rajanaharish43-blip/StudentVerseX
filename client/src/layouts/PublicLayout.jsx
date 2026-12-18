import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../components/common/Logo';
import ThemeToggle from '../components/common/ThemeToggle';
import BackgroundBackdrop from '../components/common/BackgroundBackdrop';
import AiAssistantMiniCard from '../components/common/AiAssistantMiniCard';
import Button from '../components/ui/Button';
import { useAuth } from '../contexts/AuthContext';

const CURRENT_YEAR = new Date().getFullYear();

export default function PublicLayout() {
  const { user, isEmailCodeVerified } = useAuth();
  const isVerifiedUser = Boolean(user && isEmailCodeVerified);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Features', to: '/#features' },
    { label: 'Workflow', to: '/#workflow' },
    { label: 'Contact', to: '/contact' },
  ];

  return (
    <div className="relative isolate min-h-screen flex flex-col bg-[#f4f9f9] text-slate-900 dark:bg-[#090d16] dark:text-slate-100">
      <BackgroundBackdrop variant="public" />
      <header className="sticky top-0 z-40 border-b border-[#d9eaeb] svx-glass dark:border-slate-800/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo to="/" />

          <nav className="hidden items-center gap-7 md:flex">
            {navLinks.map((item) =>
              item.to.startsWith('/#') ? (
                <a
                  key={item.label}
                  href={item.to}
                  className="svx-nav-link text-sm font-medium text-slate-600 transition-colors duration-150 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    `svx-nav-link text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? 'text-sky-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => <span data-active={isActive}>{item.label}</span>}
                </NavLink>
              )
            )}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <ThemeToggle />
            {isVerifiedUser ? (
              <Link to="/app/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#d9eaeb] bg-white text-slate-700 transition-transform duration-150 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="svx-dropdown-in border-t border-[#d9eaeb] bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900 md:hidden">
            <div className="flex flex-col gap-3">
              {navLinks.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                {isVerifiedUser ? (
                  <Link to="/app/dashboard" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full">Open Dashboard</Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" className="w-full">
                        Log in
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full">Create Free Account</Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#d9eaeb] bg-white/90 dark:border-slate-800/80 dark:bg-slate-950/60">
        <div className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <Logo to="/" showTagline />
            <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
              <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-slate-900 dark:hover:text-white">
                Terms & Conditions
              </Link>
              <Link to="/contact" className="hover:text-slate-900 dark:hover:text-white">
                Contact
              </Link>
            </div>
          </div>
          <div className="mt-8 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-500">
            © {CURRENT_YEAR} StudentVerse X. Built for students to organize coursework,
            collaborate, and stay ahead of every deadline.
          </div>
        </div>
      </footer>
      <AiAssistantMiniCard />
    </div>
  );
}
