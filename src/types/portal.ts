export interface RoleMetadataField {
  key: string;
  name: string;
  description: string;
  type: number; // Discord Metadata Types: 1 = INTEGER_LESS_THAN_OR_EQUAL, 2 = INTEGER_GREATER_THAN_OR_EQUAL, 3 = INTEGER_EQUAL, 4 = INTEGER_NOT_EQUAL, 5 = DATETIME_LESS_THAN_OR_EQUAL, 6 = DATETIME_GREATER_THAN_OR_EQUAL, 7 = BOOLEAN_EQUAL, 8 = BOOLEAN_NOT_EQUAL
  defaultValue: string | number;
}

export interface BotPortalConfig {
  botName: string;
  botHandle: string;
  botDescription: string;
  supportEmail: string;
  supportServerUrl: string;
  jurisdiction: string;
  effectiveDate: string;
  dataRetentionDays: number;
  linkedRolePlatformName: string;
  linkedRoleMetadata: RoleMetadataField[];
  slashCommands: {
    name: string;
    description: string;
    responseSummary: string;
  }[];
}

export interface PortalEnvReadiness {
  hasClientId: boolean;
  hasClientSecret: boolean;
  hasPublicKey: boolean;
  hasBotToken: boolean;
  hasAdminPasscodeEnv: boolean;
  hasAdminClaimed: boolean;
}

export interface PortalEndpoints {
  baseUrl: string;
  linkedRolesUrl: string;
  oauthRedirectUrl: string;
  interactionsUrl: string;
  termsUrl: string;
  privacyUrl: string;
}

export interface PortalInfoResponse {
  config: BotPortalConfig;
  env: PortalEnvReadiness;
  endpoints: PortalEndpoints;
}

export interface InteractionLogEntry {
  id: string;
  timestamp: string;
  type: string;
  commandName: string | null;
  verified: boolean;
  statusCode: number;
  note: string;
}

export interface VerifiedDiscordResult {
  username: string;
  globalName: string | null;
  userId: string;
  avatarUrl: string | null;
  platformName: string;
  verifiedAt: string;
  syncedMetadata: Record<string, string | number>;
}
