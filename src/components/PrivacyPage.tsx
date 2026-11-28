import { Printer } from 'lucide-react';
import type { BotPortalConfig, PortalEndpoints } from '../types/portal.ts';
import { CopyButton } from './CopyButton.tsx';

interface PrivacyPageProps {
  config: BotPortalConfig;
  endpoints: PortalEndpoints;
}

export function PrivacyPage({ config, endpoints }: PrivacyPageProps) {
  const sections = [
    {
      id: 'overview',
      title: '1. Overview',
      body: `This Privacy Policy describes how ${config.botName} (${config.botHandle}) collects, processes, stores, and deletes information when you interact with the bot on Discord, invoke slash commands via ${endpoints.interactionsUrl}, or verify your account through the Linked Roles Verification URL (${endpoints.linkedRolesUrl}).`,
    },
    {
      id: 'data-collected',
      title: '2. Information We Collect',
      body: `We collect only the minimum Discord data required to operate the bot: (a) Discord User ID, username, and display name during OAuth2 Linked Roles verification; (b) Guild (Server) ID and command metadata when you execute slash commands; and (c) Linked Role connection metadata keys (${config.linkedRoleMetadata.map((m) => m.key).join(', ')}) written to Discord's role-connection API. We do not collect message content outside explicit slash commands, nor do we sell or rent personal data.`,
    },
    {
      id: 'how-used',
      title: '3. How We Use Information',
      body: `Collected information is used strictly to: (a) cryptographically verify incoming Discord interactions; (b) authenticate your Discord account via OAuth2 and sync Linked Role verification attributes to Discord; (c) prevent abuse, spam, or unauthorized access; and (d) respond to user support or data deletion requests.`,
    },
    {
      id: 'retention',
      title: '4. Data Retention and Automatic Deletion',
      body: `Transient interaction logs and operational verification records are retained for no longer than ${config.dataRetentionDays} days unless a shorter window is required by law or you request earlier deletion. OAuth2 access tokens obtained during Linked Roles verification are used immediately to update your role connection with Discord and are not permanently stored on disk.`,
    },
    {
      id: 'third-parties',
      title: '5. Third-Party Sharing',
      body: `Information is transmitted to Discord Inc. solely as required to execute Discord API requests (such as updating your application role connection or responding to slash commands). We do not share your Discord user data with advertisers, data brokers, or unrelated third parties.`,
    },
    {
      id: 'security',
      title: '6. Security Safeguards',
      body: `All incoming Discord interaction requests are verified using Ed25519 digital signatures against our application public key. OAuth2 authorization flows use signed state tokens to prevent cross-site request forgery, and communication between your browser, this portal, and Discord APIs is encrypted over HTTPS.`,
    },
    {
      id: 'your-rights',
      title: '7. Your Privacy Rights and Data Deletion',
      body: `Depending on your location (including under GDPR and CCPA), you have the right to request access to, correction of, or deletion of data associated with your Discord User ID. You may revoke ${config.botName}'s Linked Roles authorization anytime in Discord User Settings → Authorized Apps, or email ${config.supportEmail} with your Discord User ID to request complete removal of any retained logs.`,
    },
    {
      id: 'children',
      title: "8. Children's Privacy",
      body: `${config.botName} is not directed toward individuals under the minimum age required to use Discord (13 years old, or higher in applicable jurisdictions). If we learn that data from an underage user was inadvertently processed, we will delete it promptly upon notification.`,
    },
    {
      id: 'contact',
      title: '9. Policy Updates and Contact',
      body: `We may update this Privacy Policy periodically to reflect changes in bot functionality or legal requirements. The current effective date is ${config.effectiveDate}. Direct privacy inquiries to ${config.supportEmail} or via ${config.supportServerUrl}.`,
    },
  ];

  const plainTextPrivacy = [
    `${config.botName} — Privacy Policy`,
    `Effective Date: ${config.effectiveDate}`,
    `Canonical URL: ${endpoints.privacyUrl}`,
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
              04. Privacy Policy URL
            </p>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
              Section Index
            </h2>
          </div>

          <nav aria-label="Privacy Policy sections" className="space-y-1.5">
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
            <CopyButton text={endpoints.privacyUrl} label="Copy URL" />
            <CopyButton text={plainTextPrivacy} label="Copy Text" />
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
            {config.botName} · Effective {config.effectiveDate} · Retention: {config.dataRetentionDays} Days
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400 break-all">
            {endpoints.privacyUrl}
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
