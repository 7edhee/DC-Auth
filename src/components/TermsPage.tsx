import { Printer } from 'lucide-react';
import type { BotPortalConfig, PortalEndpoints } from '../types/portal.ts';
import { CopyButton } from './CopyButton.tsx';

interface TermsPageProps {
  config: BotPortalConfig;
  endpoints: PortalEndpoints;
}

export function TermsPage({ config, endpoints }: TermsPageProps) {
  const sections = [
    {
      id: 'acceptance',
      title: '1. Acceptance of Terms',
      body: `By inviting ${config.botName} (${config.botHandle}) to a Discord server, executing slash commands, or authenticating through the Linked Roles Verification URL (${endpoints.linkedRolesUrl}), you agree to be bound by these Terms of Service. If you do not agree to these terms, you must discontinue use of the bot and revoke any granted OAuth2 permissions in your Discord Authorized Apps settings.`,
    },
    {
      id: 'discord-compliance',
      title: '2. Discord Platform Compliance',
      body: `${config.botName} operates on the Discord platform and relies on Discord APIs. Your use of the bot must at all times comply with Discord's Terms of Service, Community Guidelines, and Developer Policy. We are not affiliated with, endorsed by, or officially connected to Discord Inc.`,
    },
    {
      id: 'eligibility',
      title: '3. Eligibility and Server Administration',
      body: `You must meet the minimum age required to hold a Discord account in your jurisdiction (at least 13 years old, or higher where required by local law). Server administrators who add ${config.botName} to a guild are responsible for configuring server roles and permissions appropriately and ensuring members are informed of automated verification workflows.`,
    },
    {
      id: 'acceptable-use',
      title: '4. Acceptable Use and Prohibited Conduct',
      body: `You agree not to abuse, disrupt, or attempt to circumvent the security or rate limits of ${config.botName}. Prohibited conduct includes sending forged webhook payloads to the Interactions Endpoint, automating spam commands, attempting to reverse-engineer authentication tokens, or using Linked Roles verification to misrepresent your identity or server standing.`,
    },
    {
      id: 'linked-roles',
      title: '5. Linked Roles and OAuth2 Authorization',
      body: `When using Linked Roles verification, you authorize ${config.botName} to read your basic Discord identity and write application role connection metadata on your behalf. Role assignment inside any Discord server remains solely under the control of that server's administrators.`,
    },
    {
      id: 'availability',
      title: '6. Service Availability and Modifications',
      body: `We strive to maintain reliable uptime for ${config.botName}, its Interactions Endpoint, and its verification portal, but we provide the service on an "as is" and "as available" basis. Features, commands, or verification criteria may be modified, suspended, or discontinued at any time without prior notice.`,
    },
    {
      id: 'liability',
      title: '7. Disclaimer of Warranties and Limitation of Liability',
      body: `To the fullest extent permitted by applicable law, the operators of ${config.botName} disclaim all warranties, express or implied, including merchantability and fitness for a particular purpose. In no event shall the operators be liable for any indirect, incidental, special, or consequential damages arising from your use of or inability to use the bot, loss of server roles, or third-party Discord API outages.`,
    },
    {
      id: 'termination',
      title: '8. Termination',
      body: `We reserve the right to restrict or terminate access to ${config.botName} for any user or Discord server that violates these Terms of Service or engages in abusive behavior. You may terminate your relationship at any time by removing the bot from your server or deauthorizing the application in Discord.`,
    },
    {
      id: 'governing-law',
      title: '9. Governing Law and Contact',
      body: `These Terms of Service are governed by the laws of ${config.jurisdiction}, without regard to conflict-of-law principles. For questions, legal notices, or support inquiries, contact ${config.supportEmail} or visit our support server at ${config.supportServerUrl}.`,
    },
  ];

  const plainTextTerms = [
    `${config.botName} — Terms of Service`,
    `Effective Date: ${config.effectiveDate}`,
    `Canonical URL: ${endpoints.termsUrl}`,
    '',
    ...sections.flatMap((s) => [s.title, s.body, '']),
  ].join('\n');

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Desktop Sticky Table of Contents */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              03. Terms of Service URL
            </p>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
              Section Index
            </h2>
          </div>

          <nav aria-label="Terms of Service sections" className="space-y-1.5">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="block text-xs text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 py-0.5 transition-colors"
              >
                {section.title}
              </a>
            ))}
          </nav>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
            <CopyButton text={endpoints.termsUrl} label="Copy URL" />
            <CopyButton text={plainTextTerms} label="Copy Text" />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Legal Document */}
      <article className="lg:col-span-8 p-6 sm:p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <header className="pb-6 mb-8 border-b border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            {config.botName} · Effective {config.effectiveDate} · {config.jurisdiction}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Terms of Service
          </h1>
          <p className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
            {endpoints.termsUrl}
          </p>
        </header>

        <div className="space-y-8 max-w-[68ch]">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-2">
                {section.title}
              </h2>
              <p className="text-[15px] text-slate-700 dark:text-slate-300 leading-[1.7]">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
