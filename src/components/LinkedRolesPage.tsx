import { CheckCircle2, ExternalLink, Shield, UserCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import emblemImg from '../assets/images/bot_emblem_mark_1795844091307.jpg';
import { getStaticClientId } from '../config/portalConfig.ts';
import type { BotPortalConfig, PortalEndpoints } from '../types/portal.ts';
import { CopyButton } from './CopyButton.tsx';

interface LinkedRolesPageProps {
  config: BotPortalConfig;
  endpoints: PortalEndpoints;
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

export function LinkedRolesPage({ config, endpoints }: LinkedRolesPageProps) {
  const [emblemFailed, setEmblemFailed] = useState(false);
  const [clientIdInput, setClientIdInput] = useState(() => getStaticClientId());
  const [redirectUriInput, setRedirectUriInput] = useState(endpoints.linkedRolesUrl);
  const [authUrlPreview, setAuthUrlPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleBuildAuthUrl = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedId = clientIdInput.trim();
    if (!/^\d{17,21}$/.test(trimmedId)) {
      setError('Enter a valid Discord Application Client ID (17–21 digits).');
      return;
    }

    let safeRedirect = endpoints.linkedRolesUrl;
    try {
      const parsed = new URL(redirectUriInput.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('Invalid scheme');
      }
      safeRedirect = parsed.toString();
    } catch {
      setError('Enter a valid HTTPS OAuth2 Redirect URL.');
      return;
    }

    const params = new URLSearchParams({
      client_id: trimmedId,
      redirect_uri: safeRedirect,
      response_type: 'code',
      scope: 'identify role_connections.write',
      prompt: 'consent',
    });

    const url = `https://discord.com/oauth2/authorize?${params.toString()}`;
    setAuthUrlPreview(url);
    window.open(url, 'discord_linked_roles', 'width=540,height=740,menubar=no,toolbar=no');
  };

  const hasCallbackCode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('code');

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
            Linked Roles Verification for {config.botName}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            Authorize {config.botName} via Discord OAuth2 to verify your account identity and sync role connection attributes in participating Discord servers.
          </p>
        </div>
      </div>

      {/* Main Verification Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {hasCallbackCode && (
            <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <div className="text-sm">
                <div className="font-semibold text-emerald-900 dark:text-emerald-200">
                  Discord Authorization Code Received
                </div>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                  Discord redirected back with an OAuth2 authorization code. Note that exchanging this code for a token and calling Discord&apos;s role-connection PUT API must occur on your bot server using <code className="font-mono">DISCORD_CLIENT_SECRET</code>.
                </p>
              </div>
            </div>
          )}

          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Launch Discord Authorization
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Enter your public Discord Application Client ID and OAuth2 Redirect URI to open Discord&apos;s authorization screen directly.
            </p>
          </div>

          <form onSubmit={handleBuildAuthUrl} className="space-y-4">
            <div>
              <label
                htmlFor="discord-client-id"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Discord Application Client ID (Public)
              </label>
              <input
                id="discord-client-id"
                type="text"
                inputMode="numeric"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                placeholder="e.g. 123456789012345678"
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="discord-redirect-uri"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                OAuth2 Redirect URL
              </label>
              <input
                id="discord-redirect-uri"
                type="url"
                value={redirectUriInput}
                onChange={(e) => setRedirectUriInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              <UserCheck className="w-4 h-4" aria-hidden="true" />
              <span>Verify with Discord</span>
            </button>
          </form>

          {authUrlPreview && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Generated Discord OAuth2 Authorization URL
              </div>
              <code className="block text-[11px] font-mono text-slate-800 dark:text-slate-200 break-all p-2.5 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                {authUrlPreview}
              </code>
              <div className="flex items-center gap-3">
                <CopyButton text={authUrlPreview} label="Copy OAuth URL" />
                <a
                  href={authUrlPreview}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <span>Open in New Tab</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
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
              Static Portal URL
            </h2>
            <div className="text-xs space-y-2">
              <div className="text-slate-500 dark:text-slate-400">
                Linked Roles Verification URL
              </div>
              <div className="flex items-center justify-between gap-2">
                <code className="font-mono text-slate-800 dark:text-slate-200 break-all">
                  {endpoints.linkedRolesUrl}
                </code>
                <CopyButton text={endpoints.linkedRolesUrl} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
