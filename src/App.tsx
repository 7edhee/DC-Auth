/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InteractionsPage } from './components/InteractionsPage.tsx';
import { LinkedRolesPage } from './components/LinkedRolesPage.tsx';
import { OverviewPage, PortalRoute } from './components/OverviewPage.tsx';
import { PrivacyPage } from './components/PrivacyPage.tsx';
import { TermsPage } from './components/TermsPage.tsx';
import { getPortalEndpoints, PORTAL_CONFIG } from './config/portalConfig.ts';
import { getDirectoryPrefix, resolveAppPath } from './utils/paths.ts';

const ROUTE_TO_PATH: Record<PortalRoute, string> = {
  overview: '/index.html',
  'linked-roles': '/linked-roles.html',
  interactions: '/api/interactions',
  terms: '/terms.html',
  privacy: '/privacy.html',
};

const ROUTE_TITLES: Record<PortalRoute, string> = {
  overview: 'Linked Roles, Interactions & Legal',
  'linked-roles': 'Linked Roles Verification',
  interactions: 'Interactions Endpoint',
  terms: 'Terms of Service',
  privacy: 'Privacy Policy',
};

function detectInitialRoute(): PortalRoute {
  const clean = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (clean.endsWith('/linked-roles.html') || clean.endsWith('/linked-roles')) {
    return 'linked-roles';
  }
  if (
    clean.endsWith('/api/interactions') ||
    clean.endsWith('/api/interactions/index.html') ||
    clean.endsWith('/interactions.html') ||
    clean.endsWith('/interactions')
  ) {
    return 'interactions';
  }
  if (clean.endsWith('/terms.html') || clean.endsWith('/terms')) {
    return 'terms';
  }
  if (clean.endsWith('/privacy.html') || clean.endsWith('/privacy')) {
    return 'privacy';
  }

  const datasetPage = document.getElementById('root')?.dataset.page;
  if (
    datasetPage === 'linked-roles' ||
    datasetPage === 'interactions' ||
    datasetPage === 'terms' ||
    datasetPage === 'privacy'
  ) {
    return datasetPage;
  }

  return 'overview';
}

export default function App() {
  const [route, setRoute] = useState<PortalRoute>(() => detectInitialRoute());
  const [endpoints] = useState(() => getPortalEndpoints());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const config = PORTAL_CONFIG;

  useEffect(() => {
    const onPopState = () => {
      setRoute(detectInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = `${ROUTE_TITLES[route]} — ${config.botName}`;
  }, [route, config.botName]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const navigateTo = (nextRoute: PortalRoute) => {
    const prefix = getDirectoryPrefix();
    const targetPath = `${prefix}${ROUTE_TO_PATH[nextRoute]}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navItems: { route: PortalRoute; label: string; href: string }[] = [
    { route: 'overview', label: 'Overview', href: resolveAppPath('/index.html') },
    { route: 'linked-roles', label: 'Linked Roles', href: resolveAppPath('/linked-roles.html') },
    { route: 'interactions', label: 'Interactions', href: resolveAppPath('/api/interactions') },
    { route: 'terms', label: 'Terms', href: resolveAppPath('/terms.html') },
    { route: 'privacy', label: 'Privacy', href: resolveAppPath('/privacy.html') },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href={resolveAppPath('/index.html')}
            onClick={(e) => {
              e.preventDefault();
              navigateTo('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            {config.botName}
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            {navItems.map((item) => {
              const active = route === item.route;
              return (
                <a
                  key={item.route}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(item.route);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-slate-900 dark:hover:text-slate-100 ${
                    active
                      ? 'text-slate-900 dark:text-slate-100 underline underline-offset-8 decoration-2 decoration-indigo-600 dark:decoration-indigo-400'
                      : 'hover:underline underline-offset-8 decoration-slate-300 dark:decoration-slate-700'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (plus mobile menu toggle on small viewports) */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={resolveAppPath('/linked-roles.html')}
              onClick={(e) => {
                e.preventDefault();
                navigateTo('linked-roles');
              }}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Verify Account
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-4 space-y-2">
            {navItems.map((item) => (
              <a
                key={item.route}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(item.route);
                }}
                className={`block py-2 text-sm font-medium ${
                  route === item.route
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-10 sm:py-12">
        {route === 'overview' && (
          <OverviewPage config={config} endpoints={endpoints} onNavigate={navigateTo} />
        )}
        {route === 'linked-roles' && (
          <LinkedRolesPage config={config} endpoints={endpoints} />
        )}
        {route === 'interactions' && (
          <InteractionsPage config={config} endpoints={endpoints} />
        )}
        {route === 'terms' && <TermsPage config={config} endpoints={endpoints} />}
        {route === 'privacy' && <PrivacyPage config={config} endpoints={endpoints} />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="space-y-1">
            <div className="font-semibold text-slate-900 dark:text-slate-100">{config.botName}</div>
            <div>
              Contact: {config.supportEmail} · Not affiliated with Discord Inc.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            {navItems.map((item) => (
              <a
                key={item.route}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(item.route);
                }}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
