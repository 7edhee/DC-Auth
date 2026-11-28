import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getStaticClientId } from '../config/portalConfig.ts';
import type { PortalEndpoints } from '../types/portal.ts';
import { resolveAppPath } from '../utils/paths.ts';
import type { PortalRoute } from './OverviewPage.tsx';

interface EndpointStatusDashboardProps {
  endpoints: PortalEndpoints;
  onNavigate: (route: PortalRoute) => void;
}

type HealthState = 'checking' | 'ready' | 'partial' | 'unreachable';

interface PageProbe {
  key: string;
  label: string;
  path: string;
  url: string;
  route: PortalRoute;
  state: HealthState;
  statusLabel: string;
  httpStatus: number | null;
  latencyMs: number | null;
}

function StatusIndicator({ state, label }: { state: HealthState; label: string }) {
  if (state === 'ready') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (state === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (state === 'unreachable') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400 whitespace-nowrap">
        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
      <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function EndpointStatusDashboard({
  endpoints,
  onNavigate,
}: EndpointStatusDashboardProps) {
  const clientIdConfigured = Boolean(getStaticClientId());

  const [probes, setProbes] = useState<PageProbe[]>([
    {
      key: 'linked-roles',
      label: 'Linked Roles Verification URL',
      path: '/linked-roles.html',
      url: endpoints.linkedRolesUrl,
      route: 'linked-roles',
      state: 'checking',
      statusLabel: 'Checking...',
      httpStatus: null,
      latencyMs: null,
    },
    {
      key: 'interactions',
      label: 'Interactions Page URL',
      path: '/interactions.html',
      url: endpoints.interactionsUrl,
      route: 'interactions',
      state: 'checking',
      statusLabel: 'Checking...',
      httpStatus: null,
      latencyMs: null,
    },
    {
      key: 'terms',
      label: 'Terms of Service URL',
      path: '/terms.html',
      url: endpoints.termsUrl,
      route: 'terms',
      state: 'checking',
      statusLabel: 'Checking...',
      httpStatus: null,
      latencyMs: null,
    },
    {
      key: 'privacy',
      label: 'Privacy Policy URL',
      path: '/privacy.html',
      url: endpoints.privacyUrl,
      route: 'privacy',
      state: 'checking',
      statusLabel: 'Checking...',
      httpStatus: null,
      latencyMs: null,
    },
  ]);
  const [running, setRunning] = useState(true);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  const runHealthChecks = useCallback(async () => {
    setRunning(true);
    const targets: { key: string; label: string; path: string; url: string; route: PortalRoute }[] = [
      {
        key: 'linked-roles',
        label: 'Linked Roles Verification URL',
        path: '/linked-roles.html',
        url: endpoints.linkedRolesUrl,
        route: 'linked-roles',
      },
      {
        key: 'interactions',
        label: 'Interactions Page URL',
        path: '/interactions.html',
        url: endpoints.interactionsUrl,
        route: 'interactions',
      },
      {
        key: 'terms',
        label: 'Terms of Service URL',
        path: '/terms.html',
        url: endpoints.termsUrl,
        route: 'terms',
      },
      {
        key: 'privacy',
        label: 'Privacy Policy URL',
        path: '/privacy.html',
        url: endpoints.privacyUrl,
        route: 'privacy',
      },
    ];

    const results = await Promise.all(
      targets.map(async (target): Promise<PageProbe> => {
        const start = performance.now();
        try {
          const res = await fetch(resolveAppPath(target.path), { method: 'GET' });
          const latencyMs = Math.max(1, Math.round(performance.now() - start));
          if (res.ok) {
            return {
              ...target,
              state: 'ready',
              statusLabel: 'Reachable',
              httpStatus: res.status,
              latencyMs,
            };
          }
          return {
            ...target,
            state: 'partial',
            statusLabel: `HTTP ${res.status}`,
            httpStatus: res.status,
            latencyMs,
          };
        } catch {
          return {
            ...target,
            state: 'unreachable',
            statusLabel: 'Unreachable',
            httpStatus: null,
            latencyMs: null,
          };
        }
      })
    );

    setProbes(results);
    setCheckedAt(new Date().toLocaleTimeString());
    setRunning(false);
  }, [
    endpoints.interactionsUrl,
    endpoints.linkedRolesUrl,
    endpoints.privacyUrl,
    endpoints.termsUrl,
  ]);

  useEffect(() => {
    void runHealthChecks();
  }, [runHealthChecks]);

  const reachableCount = probes.filter((p) => p.state === 'ready').length;

  return (
    <section aria-labelledby="status-dashboard-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="status-dashboard-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Static Root HTML &amp; Endpoint Reachability
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Live verification of all static root HTML pages hosted for GitHub Pages.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {reachableCount}/4 Pages Reachable
            {checkedAt ? ` · Checked ${checkedAt}` : ''}
          </span>
          <button
            type="button"
            onClick={() => void runHealthChecks()}
            disabled={running}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{running ? 'Checking...' : 'Re-check URLs'}</span>
          </button>
        </div>
      </div>

      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {probes.map((probe, idx) => (
            <div
              key={probe.key}
              className={`p-5 flex flex-col justify-between gap-4 ${
                idx >= 2 ? 'md:border-t md:border-slate-200 md:dark:border-slate-800' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {probe.label}
                  </h3>
                  <code className="block text-xs font-mono text-slate-500 dark:text-slate-400 mt-1 break-all">
                    {probe.url}
                  </code>
                </div>
                <StatusIndicator state={probe.state} label={probe.statusLabel} />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {probe.httpStatus !== null ? `HTTP ${probe.httpStatus}` : 'Pending'}
                  {probe.latencyMs !== null ? ` · ${probe.latencyMs}ms` : ''}
                </span>
                <a
                  href={`.${probe.path}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(probe.route);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Open Page</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Static Hosting Capabilities Strip */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="text-slate-600 dark:text-slate-400">
            Static Mode: GitHub Pages serves <span className="font-mono">index.html</span>,{' '}
            <span className="font-mono">linked-roles.html</span>,{' '}
            <span className="font-mono">interactions.html</span>,{' '}
            <span className="font-mono">terms.html</span>, and{' '}
            <span className="font-mono">privacy.html</span> directly from <span className="font-mono">dist/</span>.
          </div>
          <span className="font-mono text-slate-500 dark:text-slate-400">
            VITE_DISCORD_CLIENT_ID: {clientIdConfigured ? 'Configured' : 'Optional / Enter on Page'}
          </span>
        </div>
      </div>
    </section>
  );
}
