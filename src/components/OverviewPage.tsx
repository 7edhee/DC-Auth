import { ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import heroInfraImg from '../assets/images/hero_bot_infrastructure_1795844089599.jpg';
import type { BotPortalConfig, PortalEndpoints } from '../types/portal.ts';
import { resolveAppPath } from '../utils/paths.ts';
import { CopyButton } from './CopyButton.tsx';
import { EndpointStatusDashboard } from './EndpointStatusDashboard.tsx';

export type PortalRoute = 'overview' | 'linked-roles' | 'interactions' | 'terms' | 'privacy';

interface OverviewPageProps {
  config: BotPortalConfig;
  endpoints: PortalEndpoints;
  onNavigate: (route: PortalRoute) => void;
}

export function OverviewPage({ config, endpoints, onNavigate }: OverviewPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const primaryEndpoints = [
    {
      index: '01.',
      title: 'Linked Roles Verification URL',
      meta: 'GET · Root HTML Page',
      url: endpoints.linkedRolesUrl,
      route: 'linked-roles' as PortalRoute,
      href: resolveAppPath('/linked-roles.html'),
      description: 'Discord OAuth2 verification page for syncing member role connections.',
    },
    {
      index: '02.',
      title: 'Interactions Endpoint URL',
      meta: 'GET · Endpoint Reference',
      url: endpoints.interactionsUrl,
      route: 'interactions' as PortalRoute,
      href: resolveAppPath('/api/interactions'),
      description: 'Interactions documentation, slash command registry, and Discord webhook guide.',
    },
    {
      index: '03.',
      title: 'Terms of Service URL',
      meta: 'GET · Public Legal Document',
      url: endpoints.termsUrl,
      route: 'terms' as PortalRoute,
      href: resolveAppPath('/terms.html'),
      description: 'Published terms governing bot usage, eligibility, and liability.',
    },
    {
      index: '04.',
      title: 'Privacy Policy URL',
      meta: 'GET · Public Data Notice',
      url: endpoints.privacyUrl,
      route: 'privacy' as PortalRoute,
      href: resolveAppPath('/privacy.html'),
      description: 'Explains Discord data collection, retention windows, and deletion rights.',
    },
  ];

  const portalMappings = [
    {
      portalSection: 'General Information — Linked Roles Verification URL',
      value: endpoints.linkedRolesUrl,
      hostingType: 'Static Root HTML',
      note: 'Standalone root HTML verification page opened when members click Verify in Discord.',
    },
    {
      portalSection: 'General Information — Terms of Service URL',
      value: endpoints.termsUrl,
      hostingType: 'Static Root HTML',
      note: `Root HTML legal notice published for ${config.botName}.`,
    },
    {
      portalSection: 'General Information — Privacy Policy URL',
      value: endpoints.privacyUrl,
      hostingType: 'Static Root HTML',
      note: `Root HTML privacy disclosure (${config.dataRetentionDays}-day retention policy).`,
    },
    {
      portalSection: 'Interactions Info Page (Static Documentation)',
      value: endpoints.interactionsUrl,
      hostingType: 'Static Root HTML',
      note: 'Documents slash commands and Ed25519 webhook setup for your bot gateway or worker.',
    },
  ];

  const allUrlsSummary = [
    `Linked Roles Verification URL: ${endpoints.linkedRolesUrl}`,
    `Interactions Page URL: ${endpoints.interactionsUrl}`,
    `Terms of Service URL: ${endpoints.termsUrl}`,
    `Privacy Policy URL: ${endpoints.privacyUrl}`,
  ].join('\n');

  return (
    <div className="space-y-14">
      {/* 2-Column Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch pt-2">
        <div className="lg:col-span-7 flex flex-col justify-between py-2">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tracking-wide mb-4">
              {config.botHandle} · Effective {config.effectiveDate} · Discord Application Portal
            </p>
            <h1 className="text-[clamp(2.25rem,3.6vw,3.25rem)] font-bold tracking-tight leading-[1.1] text-slate-900 dark:text-slate-100 text-balance max-w-2xl">
              Official verification, interactions, and compliance pages for {config.botName}.
            </h1>
            <p className="mt-5 text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              {config.botDescription} Every Discord Developer Portal page is built as a standalone root HTML document ready for static GitHub Pages hosting.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={resolveAppPath('/linked-roles.html')}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('linked-roles');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <span>Open Linked Roles Verification</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>

            <CopyButton
              text={allUrlsSummary}
              label="Copy All 4 URLs"
              copiedLabel="Copied All URLs"
              className="py-2.5 px-4 text-sm"
            />
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
            {!heroImgFailed ? (
              <img
                src={heroInfraImg}
                alt="Isometric architectural illustration of cryptographic verification modules and endpoint nodes"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-800">
                <ShieldCheck className="w-10 h-10 text-indigo-600 dark:text-indigo-400 mb-3" />
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {config.botName} Portal
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Linked Roles · Interactions · Terms of Service · Privacy Policy
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width Endpoint Strip */}
      <section aria-labelledby="endpoints-strip-heading">
        <div className="flex items-baseline justify-between mb-4">
          <h2
            id="endpoints-strip-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Root HTML Portal URLs
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
            4 Root HTML Pages
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {primaryEndpoints.map((item) => (
            <div key={item.title} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  {item.index} {item.meta}
                </p>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="space-y-3">
                <div className="px-2.5 py-2 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <code className="block text-[11px] font-mono text-slate-800 dark:text-slate-200 break-all">
                    {item.url}
                  </code>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <CopyButton text={item.url} />
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.route);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Open Page</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Endpoint Configuration & Reachability Status Dashboard */}
      <EndpointStatusDashboard endpoints={endpoints} onNavigate={onNavigate} />

      {/* Discord Developer Portal Mapping Table */}
      <section aria-labelledby="portal-mapping-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2
              id="portal-mapping-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Discord Developer Portal Configuration Map
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Copy each root HTML URL into the matching field in your application settings at discord.com/developers/applications.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            4 Root HTML Entries
          </span>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-4">Developer Portal Field</th>
                <th className="py-3 px-4">Live URL</th>
                <th className="py-3 px-4">Hosting Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {portalMappings.map((row) => (
                <tr
                  key={row.portalSection}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3.5 px-4 align-top">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {row.portalSection}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-md">
                      {row.note}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 align-top">
                    <code className="text-xs font-mono text-slate-800 dark:text-slate-200 break-all">
                      {row.value}
                    </code>
                  </td>
                  <td className="py-3.5 px-4 align-top whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{row.hostingType}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 align-top text-right">
                    <CopyButton text={row.value} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
