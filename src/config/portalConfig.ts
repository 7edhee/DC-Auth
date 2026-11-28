import type { BotPortalConfig, PortalEndpoints } from '../types/portal.ts';
import { getDirectoryPrefix } from '../utils/paths.ts';

export const PORTAL_CONFIG: BotPortalConfig = {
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
};

export function getPortalEndpoints(): PortalEndpoints {
  const siteBase = `${window.location.origin}${getDirectoryPrefix()}`;
  return {
    baseUrl: siteBase,
    linkedRolesUrl: `${siteBase}/linked-roles.html`,
    interactionsUrl: `${siteBase}/interactions.html`,
    termsUrl: `${siteBase}/terms.html`,
    privacyUrl: `${siteBase}/privacy.html`,
  };
}

export function getStaticClientId(): string {
  return (import.meta.env.VITE_DISCORD_CLIENT_ID as string | undefined)?.trim() || '';
}
