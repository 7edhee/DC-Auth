import { AlertCircle, CheckCircle2, Lock, Play, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type {
  BotPortalConfig,
  InteractionLogEntry,
  PortalEndpoints,
  PortalEnvReadiness,
} from '../types/portal.ts';
import { resolveAppPath } from '../utils/paths.ts';
import { CopyButton } from './CopyButton.tsx';

interface InteractionsPageProps {
  config: BotPortalConfig;
  endpoints: PortalEndpoints;
  env: PortalEnvReadiness;
  isStaticHost: boolean;
  adminToken: string | null;
  onOpenSettings: () => void;
}

export function InteractionsPage({
  config,
  endpoints,
  env,
  isStaticHost,
  adminToken,
  onOpenSettings,
}: InteractionsPageProps) {
  const [probeState, setProbeState] = useState<{
    status: number;
    body: string;
    passedGuard: boolean;
  } | null>(null);
  const [probing, setProbing] = useState(false);

  const [logs, setLogs] = useState<InteractionLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    if (!adminToken) return;
    setLogsLoading(true);
    setLogsError(null);
    try {
      const res = await fetch(resolveAppPath('/api/admin/interactions-log'), {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        setLogsError('Session expired. Unlock Owner Settings again to view logs.');
        return;
      }
      const data = await res.json();
      setLogs(Array.isArray(data.entries) ? data.entries : []);
    } catch {
      setLogsError('Could not load interaction logs.');
    } finally {
      setLogsLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    if (adminToken) {
      fetchLogs();
    }
  }, [adminToken, fetchLogs]);

  const handleRunUnsignedProbe = async () => {
    setProbing(true);
    try {
      const res = await fetch(resolveAppPath('/api/interactions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 1 }),
      });
      const text = await res.text();
      setProbeState({
        status: res.status,
        body: text,
        passedGuard: res.status === 401,
      });
      if (adminToken) {
        fetchLogs();
      }
    } catch {
      setProbeState({
        status: 0,
        body: 'Network error reaching /api/interactions',
        passedGuard: false,
      });
    } finally {
      setProbing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      {/* Header */}
      <div className="pb-8 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
          02. Interactions Endpoint URL · POST · Ed25519 Signature Verification
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          HTTP Interactions Endpoint for {config.botName}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          Discord sends HTTP POST webhooks for slash commands, buttons, and endpoint verification pings. Every request is verified against <code className="font-mono">DISCORD_PUBLIC_KEY</code> using Ed25519 over the raw payload bytes before parsing.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex-1 min-w-[240px]">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              Paste into Discord Developer Portal → Interactions Endpoint URL
            </div>
            <code className="text-sm font-mono text-slate-900 dark:text-slate-100 break-all">
              {endpoints.interactionsUrl}
            </code>
          </div>
          <CopyButton text={endpoints.interactionsUrl} label="Copy Endpoint URL" />
        </div>
      </div>

      {/* Diagnostic & Key Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Cryptographic Signature Check
            </h2>
            {env.hasPublicKey ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Public Key Active</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>DISCORD_PUBLIC_KEY Missing</span>
              </span>
            )}
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Discord requires your endpoint to reject unsigned requests with HTTP 401. Run this probe to verify that <code className="font-mono">POST /api/interactions</code> enforces signature headers.
          </p>

          <button
            type="button"
            onClick={handleRunUnsignedProbe}
            disabled={probing || isStaticHost}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isStaticHost
                ? 'Requires Node Backend for POST Probe'
                : probing
                  ? 'Testing Endpoint...'
                  : 'Test Unsigned PING Rejection'}
            </span>
          </button>

          {probeState && (
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  HTTP Status: <span className="font-mono tabular-nums">{probeState.status}</span>
                </span>
                <span
                  className={
                    probeState.passedGuard
                      ? 'font-medium text-emerald-700 dark:text-emerald-400'
                      : 'font-medium text-amber-700 dark:text-amber-400'
                  }
                >
                  {probeState.passedGuard
                    ? 'Signature Enforcement Verified (401)'
                    : 'Configure DISCORD_PUBLIC_KEY in Secrets'}
                </span>
              </div>
              <pre className="font-mono text-[11px] text-slate-600 dark:text-slate-400 overflow-x-auto pt-1">
                {probeState.body}
              </pre>
            </div>
          )}
        </div>

        {/* Supported Commands */}
        <div className="lg:col-span-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Handled Slash Commands
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {config.slashCommands.map((cmd) => (
              <div key={cmd.name} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-2">
                  <code className="text-sm font-mono font-medium text-indigo-600 dark:text-indigo-400">
                    {cmd.name}
                  </code>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Ephemeral Reply
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {cmd.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Owner-Protected Recent Webhook Activity */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Interaction Requests
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tracks recent Discord pings, commands, and signature rejections in server memory.
            </p>
          </div>
          {adminToken && (
            <button
              type="button"
              onClick={fetchLogs}
              disabled={logsLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
        </div>

        {!adminToken ? (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Unlock Owner Settings to inspect recent Discord webhook requests.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
            >
              Unlock Owner Access
            </button>
          </div>
        ) : logsError ? (
          <p className="text-sm text-red-600 dark:text-red-400">{logsError}</p>
        ) : logs.length === 0 ? (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-400">
            No interaction requests recorded yet. Run the signature probe above or save the Interactions Endpoint URL in Discord Developer Portal to trigger a live PING.
          </div>
        ) : (
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Command</th>
                  <th className="py-2.5 px-4">Result</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-900 dark:text-slate-100">
                      {entry.type}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                      {entry.commandName || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{entry.note}</td>
                    <td className="py-2.5 px-4 font-mono text-right tabular-nums text-slate-900 dark:text-slate-100">
                      {entry.statusCode}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
