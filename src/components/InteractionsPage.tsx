import { Info } from 'lucide-react';
import type { BotPortalConfig, PortalEndpoints } from '../types/portal.ts';
import { CopyButton } from './CopyButton.tsx';

interface InteractionsPageProps {
  config: BotPortalConfig;
  endpoints: PortalEndpoints;
}

export function InteractionsPage({ config, endpoints }: InteractionsPageProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-10">
      {/* Header */}
      <div className="pb-8 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
          02. Interactions Endpoint Reference · Ed25519 Signature Verification
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
          Interactions Documentation for {config.botName}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          Discord sends HTTP POST webhooks for slash commands, buttons, and endpoint verification pings. Because GitHub Pages serves static HTML only, point Discord&apos;s Interactions Endpoint URL to your bot backend or serverless worker that verifies <code className="font-mono">X-Signature-Ed25519</code>.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex-1 min-w-[240px]">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              Static Interactions Documentation URL
            </div>
            <code className="text-sm font-mono text-slate-900 dark:text-slate-100 break-all">
              {endpoints.interactionsUrl}
            </code>
          </div>
          <CopyButton text={endpoints.interactionsUrl} label="Copy Page URL" />
        </div>
      </div>

      {/* Verification Requirements & Slash Commands */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Discord Interactions Verification Rules
            </h2>
          </div>

          <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            <li>
              <strong className="text-slate-900 dark:text-slate-100">1. Signature Headers:</strong>{' '}
              Validate <code className="font-mono text-xs">X-Signature-Ed25519</code> and{' '}
              <code className="font-mono text-xs">X-Signature-Timestamp</code> against your Application Public Key over raw UTF-8 body bytes.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">2. Invalid Signatures:</strong>{' '}
              Reject any request with a missing or invalid signature using HTTP{' '}
              <code className="font-mono text-xs">401 Unauthorized</code>.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-slate-100">3. Verification PING:</strong>{' '}
              Respond to interaction <code className="font-mono text-xs">{`{"type": 1}`}</code> with HTTP{' '}
              <code className="font-mono text-xs">200</code> and JSON <code className="font-mono text-xs">{`{"type": 1}`}</code>.
            </li>
          </ul>
        </div>

        {/* Supported Commands */}
        <div className="lg:col-span-6 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Bot Slash Commands ({config.botName})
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
    </div>
  );
}
