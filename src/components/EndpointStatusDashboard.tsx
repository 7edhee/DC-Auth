import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { PortalEndpoints, PortalEnvReadiness } from '../types/portal.ts';
import { resolveAppPath } from '../utils/paths.ts';
import type { PortalRoute } from './OverviewPage.tsx';

interface EndpointStatusDashboardProps {
  endpoints: PortalEndpoints;
  env: PortalEnvReadiness;
  isStaticHost: boolean;
  onNavigate: (route: PortalRoute) => void;
}

type HealthState = 'checking' | 'ready' | 'partial' | 'unreachable';

interface ProbeResult {
  state: HealthState;
  summaryLabel: string;
  detail: string;
  httpStatus: number | null;
  latencyMs: number | null;
}

interface DashboardCheckState {
  interactions: ProbeResult;
  linkedRoles: ProbeResult;
  checkedAt: string | null;
  running: boolean;
}

const INITIAL_PROBE: ProbeResult = {
  state: 'checking',
  summaryLabel: 'Checking endpoint...',
  detail: 'Running live reachability probe.',
  httpStatus: null,
  latencyMs: null,
};

function StatusIndicator({
  state,
  label,
}: {
  state: HealthState;
  label: string;
}) {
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
  env,
  isStaticHost,
  onNavigate,
}: EndpointStatusDashboardProps) {
  const [checks, setChecks] = useState<DashboardCheckState>({
    interactions: INITIAL_PROBE,
    linkedRoles: INITIAL_PROBE,
    checkedAt: null,
    running: true,
  });

  const runHealthChecks = useCallback(async () => {
    setChecks((prev) => ({
      ...prev,
      running: true,
      interactions: { ...prev.interactions, state: 'checking', summaryLabel: 'Probing endpoint...' },
      linkedRoles: { ...prev.linkedRoles, state: 'checking', summaryLabel: 'Probing endpoint...' },
    }));

    // 1. Probe Interactions Endpoint (POST ./api/interactions)
    const probeInteractions = async (): Promise<ProbeResult> => {
      if (isStaticHost) {
        return {
          state: 'unreachable',
          summaryLabel: 'Backend Offline (Static Host)',
          detail:
            'Static hosting cannot process Discord POST webhooks. Run server.ts on Node.js/Cloud Run to verify Ed25519 signatures.',
          httpStatus: null,
          latencyMs: null,
        };
      }

      const start = performance.now();
      try {
        const res = await fetch(resolveAppPath('/api/interactions'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 1 }),
        });
        const latencyMs = Math.max(1, Math.round(performance.now() - start));

        if (res.status === 401 && env.hasPublicKey) {
          return {
            state: 'ready',
            summaryLabel: 'Configured & Reachable',
            detail:
              'Endpoint is online and actively enforcing Ed25519 signature verification against DISCORD_PUBLIC_KEY.',
            httpStatus: res.status,
            latencyMs,
          };
        }
        if (res.status === 503 || !env.hasPublicKey) {
          return {
            state: 'partial',
            summaryLabel: 'Reachable · Key Required',
            detail:
              'Endpoint responded, but DISCORD_PUBLIC_KEY is not set in server Secrets yet.',
            httpStatus: res.status,
            latencyMs,
          };
        }
        return {
          state: 'partial',
          summaryLabel: `Unexpected Response (${res.status})`,
          detail: 'Endpoint responded, but did not return the expected 401 unsigned-ping rejection.',
          httpStatus: res.status,
          latencyMs,
        };
      } catch {
        return {
          state: 'unreachable',
          summaryLabel: 'Endpoint Unreachable',
          detail: 'Could not reach POST /api/interactions on the server.',
          httpStatus: null,
          latencyMs: null,
        };
      }
    };

    // 2. Probe Linked Roles Page + OAuth URL Builder
    const probeLinkedRoles = async (): Promise<ProbeResult> => {
      const start = performance.now();
      try {
        const pageRes = await fetch(resolveAppPath('/linked-roles.html'), { method: 'GET' });
        const pageOk = pageRes.ok;

        if (isStaticHost) {
          const latencyMs = Math.max(1, Math.round(performance.now() - start));
          return {
            state: 'partial',
            summaryLabel: pageOk ? 'HTML Reachable · Backend Required' : 'Unreachable',
            detail: pageOk
              ? 'linked-roles.html loads statically, but Discord OAuth2 code exchange requires the Node.js server.'
              : 'Could not load linked-roles.html.',
            httpStatus: pageRes.status,
            latencyMs,
          };
        }

        const authRes = await fetch(resolveAppPath('/api/discord/auth-url'), { method: 'GET' });
        const latencyMs = Math.max(1, Math.round(performance.now() - start));
        const contentType = authRes.headers.get('content-type') || '';

        if (!contentType.includes('application/json')) {
          return {
            state: 'partial',
            summaryLabel: 'HTML Reachable · OAuth API Missing',
            detail:
              'Verification page loaded, but /api/discord/auth-url did not return JSON.',
            httpStatus: authRes.status,
            latencyMs,
          };
        }

        const hasFullOAuth = env.hasClientId && env.hasClientSecret;
        if (authRes.ok && hasFullOAuth) {
          return {
            state: 'ready',
            summaryLabel: 'Configured & Reachable',
            detail:
              'linked-roles.html and Discord OAuth2 token exchange are ready with DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET.',
            httpStatus: authRes.status,
            latencyMs,
          };
        }

        if (authRes.ok && env.hasClientId && !env.hasClientSecret) {
          return {
            state: 'partial',
            summaryLabel: 'Reachable · Client Secret Missing',
            detail:
              'OAuth URL builder is online, but DISCORD_CLIENT_SECRET is required to complete callback token exchange.',
            httpStatus: authRes.status,
            latencyMs,
          };
        }

        return {
          state: 'partial',
          summaryLabel: 'Reachable · OAuth Env Required',
          detail:
            'Verification page is reachable, but DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET must be added in Secrets.',
          httpStatus: authRes.status,
          latencyMs,
        };
      } catch {
        return {
          state: 'unreachable',
          summaryLabel: 'Endpoint Unreachable',
          detail: 'Failed to reach Linked Roles verification routes.',
          httpStatus: null,
          latencyMs: null,
        };
      }
    };

    const [interactions, linkedRoles] = await Promise.all([
      probeInteractions(),
      probeLinkedRoles(),
    ]);

    setChecks({
      interactions,
      linkedRoles,
      checkedAt: new Date().toLocaleTimeString(),
      running: false,
    });
  }, [env.hasClientId, env.hasClientSecret, env.hasPublicKey, isStaticHost]);

  useEffect(() => {
    void runHealthChecks();
  }, [runHealthChecks]);

  const envItems = [
    {
      key: 'DISCORD_PUBLIC_KEY',
      scope: 'Interactions Ed25519',
      configured: env.hasPublicKey,
    },
    {
      key: 'DISCORD_CLIENT_ID',
      scope: 'Linked Roles OAuth2',
      configured: env.hasClientId,
    },
    {
      key: 'DISCORD_CLIENT_SECRET',
      scope: 'OAuth2 Token Exchange',
      configured: env.hasClientSecret,
    },
    {
      key: 'DISCORD_BOT_TOKEN',
      scope: 'Role Schema Sync (Optional)',
      configured: env.hasBotToken,
    },
  ];

  const readyCount = [checks.interactions.state, checks.linkedRoles.state].filter(
    (s) => s === 'ready'
  ).length;

  return (
    <section aria-labelledby="status-dashboard-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="status-dashboard-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Endpoint Configuration &amp; Reachability Status
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Live environment state and HTTP probe status for Interactions and Linked Roles.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {readyCount}/2 Endpoints Ready
            {checks.checkedAt ? ` · Checked ${checks.checkedAt}` : ''}
          </span>
          <button
            type="button"
            onClick={() => void runHealthChecks()}
            disabled={checks.running}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${checks.running ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{checks.running ? 'Probing...' : 'Re-check Endpoints'}</span>
          </button>
        </div>
      </div>

      {/* Unified Single-Elevation Status Panel */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        {/* Two-column Endpoint Health Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
          {/* Interactions Endpoint Panel */}
          <div className="p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    POST · Ed25519 Signature Gate
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    Interactions Endpoint
                  </h3>
                </div>
                <StatusIndicator
                  state={checks.interactions.state}
                  label={checks.interactions.summaryLabel}
                />
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {checks.interactions.detail}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                <span className="truncate max-w-[260px]" title={endpoints.interactionsUrl}>
                  {endpoints.interactionsUrl}
                </span>
                {checks.interactions.httpStatus !== null && (
                  <span>· HTTP {checks.interactions.httpStatus}</span>
                )}
                {checks.interactions.latencyMs !== null && (
                  <span>· {checks.interactions.latencyMs}ms</span>
                )}
              </div>

              <a
                href="./interactions.html"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('interactions');
                }}
                className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Inspect</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Linked Roles Endpoint Panel */}
          <div className="p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    GET · Discord OAuth2 Role Sync
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    Linked Roles Verification
                  </h3>
                </div>
                <StatusIndicator
                  state={checks.linkedRoles.state}
                  label={checks.linkedRoles.summaryLabel}
                />
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {checks.linkedRoles.detail}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3 font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                <span className="truncate max-w-[260px]" title={endpoints.linkedRolesUrl}>
                  {endpoints.linkedRolesUrl}
                </span>
                {checks.linkedRoles.httpStatus !== null && (
                  <span>· HTTP {checks.linkedRoles.httpStatus}</span>
                )}
                {checks.linkedRoles.latencyMs !== null && (
                  <span>· {checks.linkedRoles.latencyMs}ms</span>
                )}
              </div>

              <a
                href="./linked-roles.html"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('linked-roles');
                }}
                className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
              >
                <span>Open Verification</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Server Environment Variables Strip */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
          {envItems.map((item) => (
            <div key={item.key} className="px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                  {item.key}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {item.scope}
                </div>
              </div>
              {item.configured ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Set</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Missing</span>
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
