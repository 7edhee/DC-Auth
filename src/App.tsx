/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InteractionsPage } from './components/InteractionsPage.tsx';
import { LinkedRolesPage } from './components/LinkedRolesPage.tsx';
import { OverviewPage, PortalRoute } from './components/OverviewPage.tsx';
import { OwnerDrawer } from './components/OwnerDrawer.tsx';
import { PrivacyPage } from './components/PrivacyPage.tsx';
import { TermsPage } from './components/TermsPage.tsx';
import type {
  BotPortalConfig,
  PortalEndpoints,
  PortalEnvReadiness,
  PortalInfoResponse,
} from './types/portal.ts';

const ROUTE_TO_FILENAME: Record<PortalRoute, string> = {
  overview: 'index.html',
  'linked-roles': 'linked-roles.html',
  interactions: 'interactions.html',
  terms: 'terms.html',
  privacy: 'privacy.html',
};

const ROUTE_TITLES: Record<PortalRoute, string> = {
  overview: 'Linked Roles, Interactions & Legal',
  'linked-roles': 'Linked Roles Verification',
  interactions: 'Interactions Endpoint',
  terms: 'Terms of Service',
  privacy: 'Privacy Policy',
};

function getDirectoryPrefix(): string {
  const path = window.location.pathname;
  // Strip known page filename or extensionless slug at the end while preserving /<repo>/ prefix
  const stripped = path.replace(
    /\/(?:index|linked-roles|interactions|terms|privacy)(?:\.html)?\/?$/i,
    ''
  );
  if (stripped === '' || stripped === '/') {
    return '';
  }
  return stripped.endsWith('/') ? stripped.slice(0, -1) : stripped;
}

function detectInitialRoute(): PortalRoute {
  const clean = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (clean.endsWith('/linked-roles.html') || clean.endsWith('/linked-roles')) {
    return 'linked-roles';
  }
  if (clean.endsWith('/interactions.html') || clean.endsWith('/interactions')) {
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

function buildFallbackPortalInfo(): PortalInfoResponse {
  const siteBase = `${window.location.origin}${getDirectoryPrefix()}`;
  return {
    config: {
      botName: 'tiagoverse',
      botHandle: 'tiagoverse',
      botDescription:
        'Community verification, linked role synchronization, and slash-command automation for Discord servers.',
      supportEmail: 'support@example.com',
      supportServerUrl: 'https://discord.com',
      jurisdiction: 'State of Delaware, United States',
      effectiveDate: '2026-11-27',
      dataRetentionDays: 30,
      linkedRolePlatformName: 'Verified Member',
      linkedRoleMetadata: [
        {
          key: 'verified_account',
          name: 'Verified Account',
          description: 'Confirms the user completed OAuth2 verification through the bot portal.',
          type: 7,
          defaultValue: 1,
        },
        {
          key: 'account_standing',
          name: 'Standing Level',
          description: 'Minimum verification standing score assigned during role sync.',
          type: 2,
          defaultValue: 1,
        },
      ],
      slashCommands: [
        {
          name: '/verify',
          description: 'Sends an ephemeral verification prompt linking to the Linked Roles Verification URL.',
          responseSummary: 'Returns a private button opening linked-roles.html.',
        },
        {
          name: '/status',
          description: 'Reports bot command responsiveness and links to the compliance portal.',
          responseSummary: 'Returns operational summary and portal URLs.',
        },
        {
          name: '/legal',
          description: 'Displays direct links to the Terms of Service and Privacy Policy.',
          responseSummary: 'Returns ephemeral links to terms.html and privacy.html.',
        },
      ],
    },
    env: {
      hasClientId: false,
      hasClientSecret: false,
      hasPublicKey: false,
      hasBotToken: false,
      hasAdminPasscodeEnv: false,
      hasAdminClaimed: false,
    },
    endpoints: {
      baseUrl: siteBase,
      linkedRolesUrl: `${siteBase}/linked-roles.html`,
      oauthRedirectUrl: `${siteBase}/api/discord/callback`,
      interactionsUrl: `${siteBase}/api/interactions`,
      termsUrl: `${siteBase}/terms.html`,
      privacyUrl: `${siteBase}/privacy.html`,
    },
  };
}

export default function App() {
  const [route, setRoute] = useState<PortalRoute>(() => detectInitialRoute());
  const [portalInfo, setPortalInfo] = useState<PortalInfoResponse>(() => buildFallbackPortalInfo());
  const [isStaticHost, setIsStaticHost] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('./api/portal-info')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          if (active) setIsStaticHost(true);
          return null;
        }
        return (await res.json()) as PortalInfoResponse;
      })
      .then((data) => {
        if (active && data?.config && data?.endpoints) {
          setPortalInfo(data);
          setIsStaticHost(false);
        }
      })
      .catch(() => {
        if (active) setIsStaticHost(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(detectInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = `${ROUTE_TITLES[route]} — ${portalInfo.config.botName}`;
  }, [route, portalInfo.config.botName]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const navigateTo = (nextRoute: PortalRoute) => {
    const prefix = getDirectoryPrefix();
    const targetPath = `${prefix}/${ROUTE_TO_FILENAME[nextRoute]}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navItems: { route: PortalRoute; label: string; href: string }[] = [
    { route: 'overview', label: 'Overview', href: './index.html' },
    { route: 'linked-roles', label: 'Linked Roles', href: './linked-roles.html' },
    { route: 'interactions', label: 'Interactions', href: './interactions.html' },
    { route: 'terms', label: 'Terms', href: './terms.html' },
    { route: 'privacy', label: 'Privacy', href: './privacy.html' },
  ];

  const config: BotPortalConfig = portalInfo.config;
  const endpoints: PortalEndpoints = portalInfo.endpoints;
  const env: PortalEnvReadiness = portalInfo.env;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="./index.html"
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
              href="./linked-roles.html"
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
          <OverviewPage
            config={config}
            endpoints={endpoints}
            env={env}
            isStaticHost={isStaticHost}
            onNavigate={navigateTo}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}
        {route === 'linked-roles' && (
          <LinkedRolesPage
            config={config}
            endpoints={endpoints}
            env={env}
            isStaticHost={isStaticHost}
          />
        )}
        {route === 'interactions' && (
          <InteractionsPage
            config={config}
            endpoints={endpoints}
            env={env}
            isStaticHost={isStaticHost}
            adminToken={adminToken}
            onOpenSettings={() => setSettingsOpen(true)}
          />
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

            {!isStaticHost && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                Bot Settings
              </button>
            )}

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

      {!isStaticHost && (
        <OwnerDrawer
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          config={config}
          env={env}
          adminToken={adminToken}
          onAuthenticated={(token, updatedEnv) => {
            setAdminToken(token);
            if (updatedEnv) {
              setPortalInfo((prev) => ({ ...prev, env: updatedEnv }));
            }
          }}
          onLogout={() => setAdminToken(null)}
          onConfigUpdated={(updatedConfig) =>
            setPortalInfo((prev) => ({ ...prev, config: updatedConfig }))
          }
        />
      )}
    </div>
  );
}
