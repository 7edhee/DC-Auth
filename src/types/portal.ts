export interface RoleMetadataField {
  key: string;
  name: string;
  description: string;
  type: number;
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

export interface PortalEndpoints {
  baseUrl: string;
  linkedRolesUrl: string;
  interactionsUrl: string;
  termsUrl: string;
  privacyUrl: string;
}
