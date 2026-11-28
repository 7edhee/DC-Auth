import { AlertTriangle, CheckCircle2, ExternalLink, Shield, UserCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import emblemImg from '../assets/images/bot_emblem_mark_1795844091307.jpg';
import type {
  BotPortalConfig,
  PortalEndpoints,
  PortalEnvReadiness,
  VerifiedDiscordResult,
} from '../types/portal.ts';
import { resolveAppPath } from '../utils/paths.ts';
import { CopyButton } from './CopyButton.tsx';

interface LinkedRolesPageProps {
  config: BotPortalConfig;
  endpoints: PortalEndpoints;
  env: PortalEnvReadiness;
  isStaticHost: boolean;
}

const METADATA_TYPE_LABELS: Record<number, string> = {
  1: 'Integer <=',
  2: 'Integer >=',
  3: 'Integer =',
  4: 'Integer !=',
  5: 'Datetime <=',
  6: 'Datetime >=',
  7: 'Boolean =',
  8: 'Boolean !=',
};

export function LinkedRolesPage({ config, endpoints, env, isStaticHost }: LinkedRolesPageProps) {
  const [emblemFailed, setEmblemFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fallbackAuthUrl, setFallbackAuthUrl] = useState<string | null>(null);
  const [verifiedResult, setVerifiedResult] = useState<VerifiedDiscordResult | null>(null);
  const [standaloneUser, setStandaloneUser] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('verified') === '1') {
      setStandaloneUser(params.get('user') || 'Discord Member');
    }
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const origin = event.origin || '';
      const isTrusted =
        origin === window.location.origin ||
        origin.endsWith('.run.app') ||
        origin.endsWith('.vercel.app') ||
        origin.includes('localhost');
      if (!isTrusted) return;

      if (event.data?.type === 'DISCORD_LINKED_ROLE_SUCCESS' && event.data?.result) {
        setVerifiedResult(event.data.result as VerifiedDiscordResult);
        setError(null);
        setLoading(false);
      } else if (event.data?.type === 'DISCORD_LINKED_ROLE_ERROR') {
        setError(event.data?.error || 'Discord verification failed.');
        setLoading(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleStartVerification = async () => {
    setLoading(true);
    setError(null);
    setFallbackAuthUrl(null);

    try {
      const res = await fetch(resolveAppPath('/api/discord/auth-url'));
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not initiate Discord OAuth verification.');
        setLoading(false);
        return;
      }

      const authUrl: string = data.url;
      const inIframe = window.self !== window.top;

      if (inIframe) {
        const popup = window.open(
          authUrl,
          'discord_linked_roles',
          'width=540,height=740,menubar=no,toolbar=no'
        );
        if (!popup) {
          setFallbackAuthUrl(authUrl);
          setError('Popup was blocked by your browser. Use the direct Discord authorization link below.');
          setLoading(false);
        }
      } else {
        // When opened directly as a standalone root HTML tab from Discord
        const popup = window.open(
          authUrl,
          'discord_linked_roles',
          'width=540,height=740,menubar=no,toolbar=no'
        );
        if (!popup) {
          window.location.assign(authUrl);
        }
      }
    } catch {
      setError('Network error while contacting the verification server.');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
        <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shrink-0">
          {!emblemFailed ? (
            <img
              src={emblemImg}
              alt={`${config.botName} verification emblem`}
              referrerPolicy="no-referrer"
              onError={() => setEmblemFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-indigo-50 dark:bg-indigo-950/50">
              <Shield className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
            01. Linked Roles Verification URL · Scopes: identify, role_connections.write
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Verify your account for {config.botName}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            Authorize {config.botName} via Discord OAuth2 to sync your role connection attributes and unlock Linked Roles inside participating Discord servers.
          </p>
        </div>
      </div>

      {/* Main Verification Action Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {verifiedResult ? (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Role Connection Verified
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Linked Role metadata was pushed to Discord for{' '}
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {verifiedResult.globalName || verifiedResult.username}
                    </span>
                    . You can return to Discord and refresh your server roles.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2 text-xs">
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Discord User ID</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {verifiedResult.userId}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Platform Label</span>
                  <span className="text-slate-900 dark:text-slate-100">
                    {verifiedResult.platformName}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Verified At</span>
                  <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {new Date(verifiedResult.verifiedAt).toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartVerification}
                className="px-4 py-2 text-sm font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Re-verify Account
              </button>
            </div>
          ) : standaloneUser ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Verification Complete for {standaloneUser}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Your Discord role connection metadata has been updated. You may now return to Discord.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartVerification}
                className="px-4 py-2 text-sm font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Run Verification Again
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Connect Discord Account
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Clicking below opens Discord&apos;s official authorization screen. Only your basic Discord profile identifier and role connection status are accessed.
                </p>
              </div>

              {isStaticHost ? (
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-sm">
                  <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                    Static Hosting Mode (GitHub Pages)
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    This page is currently served as static HTML. Because Discord Linked Roles requires exchanging an OAuth2 code with your <code className="font-mono">DISCORD_CLIENT_SECRET</code> on a server, point your Discord OAuth2 Redirect and Linked Roles backend API to your Node.js/Cloud Run server (<code className="font-mono">server.ts</code>) when completing live token exchanges.
                  </p>
                </div>
              ) : (!env.hasClientId || !env.hasClientSecret) && (
                <div className="p-4 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200 mb-1">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Discord OAuth Credentials Needed</span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    To test live Discord OAuth verification, add <code className="font-mono">DISCORD_CLIENT_ID</code> and{' '}
                    <code className="font-mono">DISCORD_CLIENT_SECRET</code> in Secrets, and register{' '}
                    <code className="font-mono break-all">{endpoints.oauthRedirectUrl}</code> under OAuth2 Redirects in the Discord Developer Portal.
                  </p>
                </div>
              )}

              {error && (
                <div className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300" role="alert">
                  {error}
                </div>
              )}

              {fallbackAuthUrl && (
                <div>
                  <a
                    href={fallbackAuthUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <span>Open Discord Authorization in New Tab</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              )}

              <button
                type="button"
                onClick={handleStartVerification}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>{loading ? 'Waiting for Discord...' : 'Verify with Discord'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Metadata Schema & URL Reference */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Synced Role Metadata Fields
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {config.linkedRoleMetadata.map((field) => (
                <div key={field.key} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {field.name}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {METADATA_TYPE_LABELS[field.type] || `Type ${field.type}`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {field.description}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                    key: {field.key} · value: {field.defaultValue}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Developer Portal URLs
            </h2>
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400 mb-1">
                  Linked Roles Verification URL
                </div>
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-slate-800 dark:text-slate-200 break-all">
                    {endpoints.linkedRolesUrl}
                  </code>
                  <CopyButton text={endpoints.linkedRolesUrl} />
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400 mb-1">
                  OAuth2 Redirect URL
                </div>
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-slate-800 dark:text-slate-200 break-all">
                    {endpoints.oauthRedirectUrl}
                  </code>
                  <CopyButton text={endpoints.oauthRedirectUrl} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
