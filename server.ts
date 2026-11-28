import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import type {
  BotPortalConfig,
  InteractionLogEntry,
  PortalEndpoints,
  PortalInfoResponse,
  VerifiedDiscordResult,
} from './src/types/portal.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'portal-config.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

// Ephemeral signing key fallback for OAuth state and admin bearer tokens when SESSION_SECRET is unset
const SIGNING_KEY = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const DEFAULT_CONFIG: BotPortalConfig = {
  botName: 'SentinelBot',
  botHandle: 'SentinelBot#0420',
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
      type: 7, // BOOLEAN_EQUAL
      defaultValue: 1,
    },
    {
      key: 'account_standing',
      name: 'Standing Level',
      description: 'Minimum verification standing score assigned during role sync.',
      type: 2, // INTEGER_GREATER_THAN_OR_EQUAL
      defaultValue: 1,
    },
  ],
  slashCommands: [
    {
      name: '/verify',
      description: 'Sends an ephemeral verification prompt linking to the Linked Roles Verification URL.',
      responseSummary: 'Returns a private button opening /linked-roles.',
    },
    {
      name: '/status',
      description: 'Reports bot command responsiveness and links to the compliance portal.',
      responseSummary: 'Returns operational summary and portal URLs.',
    },
    {
      name: '/legal',
      description: 'Displays direct links to the Terms of Service and Privacy Policy.',
      responseSummary: 'Returns ephemeral links to /terms and /privacy.',
    },
  ],
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readConfig(): BotPortalConfig {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<BotPortalConfig>;
      return {
        ...DEFAULT_CONFIG,
        ...parsed,
        linkedRoleMetadata: Array.isArray(parsed.linkedRoleMetadata)
          ? parsed.linkedRoleMetadata
          : DEFAULT_CONFIG.linkedRoleMetadata,
        slashCommands: Array.isArray(parsed.slashCommands)
          ? parsed.slashCommands
          : DEFAULT_CONFIG.slashCommands,
      };
    }
  } catch (err) {
    console.error('Failed to read portal config, falling back to defaults:', err);
  }
  return DEFAULT_CONFIG;
}

function writeConfig(config: BotPortalConfig): void {
  ensureDataDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
}

interface AdminAuthRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

function readAdminAuth(): AdminAuthRecord | null {
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
      const parsed = JSON.parse(raw) as AdminAuthRecord;
      if (parsed.salt && parsed.hash) {
        return parsed;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function hashPasscode(passcode: string, saltHex?: string): Promise<{ salt: string; hash: string }> {
  return new Promise((resolve, reject) => {
    const salt = saltHex || crypto.randomBytes(16).toString('hex');
    crypto.scrypt(passcode, salt, 64, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ salt, hash: derivedKey.toString('hex') });
    });
  });
}

function timingSafeCompareText(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function signToken(payload: Record<string, unknown>, ttlSeconds: number): string {
  const data = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_KEY).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SIGNING_KEY).update(encoded).digest('base64url');
  if (!timingSafeCompareText(sig, expectedSig)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function getBaseUrl(): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  return `http://localhost:${PORT}`;
}

function buildEndpoints(): PortalEndpoints {
  const baseUrl = getBaseUrl();
  return {
    baseUrl,
    linkedRolesUrl: `${baseUrl}/linked-roles.html`,
    oauthRedirectUrl: `${baseUrl}/api/discord/callback`,
    interactionsUrl: `${baseUrl}/api/interactions`,
    termsUrl: `${baseUrl}/terms.html`,
    privacyUrl: `${baseUrl}/privacy.html`,
  };
}

function getEnvReadiness() {
  const adminEnv = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const adminClaimed = Boolean(readAdminAuth());
  return {
    hasClientId: Boolean(process.env.DISCORD_CLIENT_ID?.trim()),
    hasClientSecret: Boolean(process.env.DISCORD_CLIENT_SECRET?.trim()),
    hasPublicKey: Boolean(process.env.DISCORD_PUBLIC_KEY?.trim()),
    hasBotToken: Boolean(process.env.DISCORD_BOT_TOKEN?.trim()),
    hasAdminPasscodeEnv: adminEnv,
    hasAdminClaimed: adminClaimed,
  };
}

function sanitizeHttpUrl(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function verifyDiscordEd25519(
  rawBody: Buffer,
  signatureHex: string,
  timestamp: string,
  publicKeyHex: string
): boolean {
  if (!/^[0-9a-fA-F]{64}$/.test(publicKeyHex)) return false;
  if (!/^[0-9a-fA-F]{128}$/.test(signatureHex)) return false;
  if (!timestamp || timestamp.length > 32) return false;

  try {
    // Ed25519 SPKI DER header (12 bytes) + 32-byte raw public key
    const spkiPrefix = Buffer.from('302a300506032b6570032100', 'hex');
    const pubKeyBytes = Buffer.from(publicKeyHex, 'hex');
    const keyObj = crypto.createPublicKey({
      key: Buffer.concat([spkiPrefix, pubKeyBytes]),
      format: 'der',
      type: 'spki',
    });
    const message = Buffer.concat([Buffer.from(timestamp, 'utf8'), rawBody]);
    const signature = Buffer.from(signatureHex, 'hex');
    return crypto.verify(null, message, keyObj, signature);
  } catch {
    return false;
  }
}

const interactionLog: InteractionLogEntry[] = [];

function pushInteractionLog(entry: Omit<InteractionLogEntry, 'id' | 'timestamp'>): void {
  interactionLog.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (interactionLog.length > 25) {
    interactionLog.length = 25;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyToken<{ role: string; exp: number }>(token);
  if (!payload || payload.role !== 'owner') {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // 1. Discord Interactions Endpoint MUST read raw body BEFORE express.json()
  const handleInteractions = (req: Request, res: Response) => {
    const publicKey = process.env.DISCORD_PUBLIC_KEY?.trim();
    if (!publicKey) {
      pushInteractionLog({
        type: 'UNCONFIGURED',
        commandName: null,
        verified: false,
        statusCode: 503,
        note: 'DISCORD_PUBLIC_KEY not configured on server',
      });
      res.status(503).json({ error: 'DISCORD_PUBLIC_KEY is not configured.' });
      return;
    }

    const signature = req.header('X-Signature-Ed25519') || '';
    const timestamp = req.header('X-Signature-Timestamp') || '';
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');

    const isValid = verifyDiscordEd25519(rawBody, signature, timestamp, publicKey);
    if (!isValid) {
      pushInteractionLog({
        type: 'SIGNATURE_REJECTED',
        commandName: null,
        verified: false,
        statusCode: 401,
        note: 'Missing or invalid X-Signature-Ed25519 header',
      });
      res.status(401).send('Invalid request signature');
      return;
    }

    let interaction: {
      type?: number;
      data?: { name?: string; custom_id?: string };
    };
    try {
      interaction = JSON.parse(rawBody.toString('utf8'));
    } catch {
      res.status(400).json({ error: 'Malformed JSON body' });
      return;
    }

    const config = readConfig();
    const endpoints = buildEndpoints();

    // Type 1: PING (Discord Endpoint Validation)
    if (interaction.type === 1) {
      pushInteractionLog({
        type: 'PING (1)',
        commandName: null,
        verified: true,
        statusCode: 200,
        note: 'Discord endpoint verification ping acknowledged',
      });
      res.status(200).json({ type: 1 });
      return;
    }

    // Type 2: APPLICATION_COMMAND
    if (interaction.type === 2) {
      const cmdName = interaction.data?.name || 'unknown';
      pushInteractionLog({
        type: 'APPLICATION_COMMAND (2)',
        commandName: `/${cmdName}`,
        verified: true,
        statusCode: 200,
        note: `Handled slash command /${cmdName}`,
      });

      if (cmdName === 'verify') {
        res.status(200).json({
          type: 4,
          data: {
            flags: 64,
            content: `Complete account verification for **${config.botName}** using the Linked Roles Verification portal.`,
            components: [
              {
                type: 1,
                components: [
                  {
                    type: 2,
                    style: 5,
                    label: 'Open Linked Roles Verification',
                    url: endpoints.linkedRolesUrl,
                  },
                ],
              },
            ],
          },
        });
        return;
      }

      if (cmdName === 'legal') {
        res.status(200).json({
          type: 4,
          data: {
            flags: 64,
            content: `Official compliance documents for **${config.botName}**:\n• Terms of Service: ${endpoints.termsUrl}\n• Privacy Policy: ${endpoints.privacyUrl}`,
          },
        });
        return;
      }

      res.status(200).json({
        type: 4,
        data: {
          flags: 64,
          content: `**${config.botName}** received \`/${cmdName}\`. Portal endpoints are active at ${endpoints.baseUrl}.`,
        },
      });
      return;
    }

    // Type 3: MESSAGE_COMPONENT
    if (interaction.type === 3) {
      const customId = interaction.data?.custom_id || 'component';
      pushInteractionLog({
        type: 'MESSAGE_COMPONENT (3)',
        commandName: customId,
        verified: true,
        statusCode: 200,
        note: `Handled component interaction ${customId}`,
      });
      res.status(200).json({
        type: 4,
        data: {
          flags: 64,
          content: `Action \`${customId}\` acknowledged by **${config.botName}**.`,
        },
      });
      return;
    }

    res.status(400).json({ error: 'Unsupported interaction type' });
  };

  app.post(
    ['/api/interactions', '/api/interactions/', '/interactions', '/interactions/'],
    express.raw({ type: 'application/json', limit: '256kb' }),
    handleInteractions
  );

  // Standard JSON parser for remaining API routes
  app.use(express.json({ limit: '256kb' }));

  // 2. Public Portal Info
  app.get('/api/portal-info', (_req, res) => {
    const payload: PortalInfoResponse = {
      config: readConfig(),
      env: getEnvReadiness(),
      endpoints: buildEndpoints(),
    };
    res.json(payload);
  });

  // 3. Linked Roles OAuth2 Flow (Discord)
  app.get('/api/discord/auth-url', (req, res) => {
    const clientId = process.env.DISCORD_CLIENT_ID?.trim();
    if (!clientId) {
      res.status(503).json({
        error: 'DISCORD_CLIENT_ID is not configured. Add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Secrets.',
      });
      return;
    }

    const mode = req.query.mode === 'redirect' ? 'redirect' : 'popup';
    const { oauthRedirectUrl } = buildEndpoints();
    const state = signToken({ nonce: crypto.randomBytes(16).toString('hex'), mode }, 600);

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: oauthRedirectUrl,
      response_type: 'code',
      scope: 'identify role_connections.write',
      state,
      prompt: 'consent',
    });

    res.json({
      url: `https://discord.com/oauth2/authorize?${params.toString()}`,
      redirectUri: oauthRedirectUrl,
    });
  });

  const handleDiscordCallback = async (req: Request, res: Response) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

    const sendPopupOrRedirectError = (message: string) => {
      const safeJson = JSON.stringify({ type: 'DISCORD_LINKED_ROLE_ERROR', error: message }).replace(
        /</g,
        '\\u003c'
      );
      res.status(400).send(`<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Verification Error</title></head>
  <body style="font-family: system-ui, sans-serif; padding: 32px; background: #f8fafc; color: #0f172a;">
    <h1 style="font-size: 18px; margin-bottom: 8px;">Discord Verification Could Not Complete</h1>
    <p style="font-size: 14px; color: #475569; margin-bottom: 16px;">${escapeHtml(message)}</p>
    <a href="/linked-roles.html" style="color: #4f46e5; font-size: 14px; font-weight: 600;">Return to Linked Roles Page</a>
    <script>
      if (window.opener) {
        window.opener.postMessage(${safeJson}, '*');
        setTimeout(() => window.close(), 400);
      }
    </script>
  </body>
</html>`);
    };

    if (oauthError) {
      sendPopupOrRedirectError(`Discord returned authorization error: ${oauthError}`);
      return;
    }

    if (!code || !state) {
      sendPopupOrRedirectError('Missing authorization code or state parameter.');
      return;
    }

    const verifiedState = verifyToken<{ nonce: string; mode?: string; exp: number }>(state);
    if (!verifiedState) {
      sendPopupOrRedirectError('Verification state expired or failed integrity check. Please try again.');
      return;
    }

    const clientId = process.env.DISCORD_CLIENT_ID?.trim();
    const clientSecret = process.env.DISCORD_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      sendPopupOrRedirectError('Discord OAuth credentials are not configured on the server.');
      return;
    }

    const { oauthRedirectUrl } = buildEndpoints();
    const config = readConfig();

    try {
      // Exchange code for OAuth access token
      const tokenBody = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: oauthRedirectUrl,
      });

      const tokenRes = await fetch('https://discord.com/api/v10/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenBody.toString(),
      });

      if (!tokenRes.ok) {
        const errText = await tokenRes.text();
        console.error('Discord token exchange failed:', tokenRes.status, errText);
        sendPopupOrRedirectError('Failed to exchange Discord authorization code.');
        return;
      }

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        sendPopupOrRedirectError('Discord did not return an access token.');
        return;
      }

      // Fetch authenticated Discord user profile
      const userRes = await fetch('https://discord.com/api/v10/users/@me', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      if (!userRes.ok) {
        sendPopupOrRedirectError('Failed to read Discord user profile.');
        return;
      }

      const user = (await userRes.json()) as {
        id: string;
        username: string;
        global_name?: string | null;
        avatar?: string | null;
      };

      // Build metadata map from bot configuration
      const metadataPayload: Record<string, string | number> = {};
      for (const field of config.linkedRoleMetadata) {
        if (field.key && /^[a-z0-9_]{1,50}$/.test(field.key)) {
          metadataPayload[field.key] = field.defaultValue;
        }
      }

      // Push Linked Role Connection metadata to Discord
      const roleConnRes = await fetch(
        `https://discord.com/api/v10/users/@me/applications/${encodeURIComponent(clientId)}/role-connection`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            platform_name: config.linkedRolePlatformName || config.botName,
            platform_username: user.global_name || user.username,
            metadata: metadataPayload,
          }),
        }
      );

      if (!roleConnRes.ok) {
        const errText = await roleConnRes.text();
        console.error('Discord role-connection update failed:', roleConnRes.status, errText);
        sendPopupOrRedirectError(
          'Authorized Discord user, but updating Linked Role metadata failed. Ensure Linked Role metadata schema is registered in Discord Developer Portal.'
        );
        return;
      }

      const avatarUrl = user.avatar
        ? `https://cdn.discordapp.com/avatars/${encodeURIComponent(user.id)}/${encodeURIComponent(user.avatar)}.png?size=128`
        : null;

      const result: VerifiedDiscordResult = {
        username: user.username,
        globalName: user.global_name ?? null,
        userId: user.id,
        avatarUrl,
        platformName: config.linkedRolePlatformName || config.botName,
        verifiedAt: new Date().toISOString(),
        syncedMetadata: metadataPayload,
      };

      const safePostMessage = JSON.stringify({
        type: 'DISCORD_LINKED_ROLE_SUCCESS',
        result,
      }).replace(/</g, '\\u003c');

      res.status(200).send(`<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Linked Role Verified</title></head>
  <body style="font-family: system-ui, sans-serif; padding: 32px; background: #f8fafc; color: #0f172a;">
    <h1 style="font-size: 20px; margin-bottom: 8px;">Linked Role Verified</h1>
    <p style="font-size: 14px; color: #475569; margin-bottom: 16px;">
      <strong>${escapeHtml(result.globalName || result.username)}</strong> is now verified for ${escapeHtml(config.botName)}. You may return to Discord.
    </p>
    <a href="/linked-roles.html?verified=1&user=${encodeURIComponent(result.globalName || result.username)}" style="color: #4f46e5; font-size: 14px; font-weight: 600;">View Verification Summary</a>
    <script>
      if (window.opener) {
        window.opener.postMessage(${safePostMessage}, '*');
        setTimeout(() => window.close(), 250);
      }
    </script>
  </body>
</html>`);
    } catch (err) {
      console.error('Discord Linked Role OAuth callback error:', err);
      sendPopupOrRedirectError('Unexpected server error while verifying with Discord.');
    }
  };

  app.get(['/api/discord/callback', '/api/discord/callback/'], handleDiscordCallback);

  // 4. Owner Authentication (First-run Claim or Env Passcode)
  app.post('/api/admin/claim', async (req, res) => {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(409).json({
        error: 'An ADMIN_PASSCODE environment variable is already configured. Sign in with that passcode.',
      });
      return;
    }

    if (readAdminAuth()) {
      res.status(409).json({ error: 'Owner passcode has already been claimed.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Passcode must be between 8 and 128 characters.' });
      return;
    }

    const { salt, hash } = await hashPasscode(passcode);
    ensureDataDir();
    fs.writeFileSync(
      ADMIN_AUTH_FILE,
      JSON.stringify({ salt, hash, claimedAt: new Date().toISOString() }, null, 2),
      'utf8'
    );

    const token = signToken({ role: 'owner' }, 4 * 3600);
    res.json({ token, env: getEnvReadiness() });
  });

  app.post('/api/admin/login', async (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      if (!timingSafeCompareText(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid owner passcode.' });
        return;
      }
      const token = signToken({ role: 'owner' }, 4 * 3600);
      res.json({ token });
      return;
    }

    const record = readAdminAuth();
    if (!record) {
      res.status(400).json({ error: 'Owner passcode has not been claimed yet.' });
      return;
    }

    const { hash } = await hashPasscode(passcode, record.salt);
    if (!timingSafeCompareText(hash, record.hash)) {
      res.status(401).json({ error: 'Invalid owner passcode.' });
      return;
    }

    const token = signToken({ role: 'owner' }, 4 * 3600);
    res.json({ token });
  });

  // 5. Protected Owner Config & Metadata Sync Routes
  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const current = readConfig();
    const body = req.body as Partial<BotPortalConfig>;

    const botName =
      typeof body.botName === 'string' && body.botName.trim().length > 0
        ? body.botName.trim().slice(0, 60)
        : current.botName;

    const botHandle =
      typeof body.botHandle === 'string' && body.botHandle.trim().length > 0
        ? body.botHandle.trim().slice(0, 60)
        : current.botHandle;

    const botDescription =
      typeof body.botDescription === 'string' && body.botDescription.trim().length > 0
        ? body.botDescription.trim().slice(0, 400)
        : current.botDescription;

    const supportEmail =
      typeof body.supportEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.supportEmail.trim())
        ? body.supportEmail.trim().slice(0, 120)
        : current.supportEmail;

    const supportServerUrl = sanitizeHttpUrl(body.supportServerUrl, current.supportServerUrl);

    const jurisdiction =
      typeof body.jurisdiction === 'string' && body.jurisdiction.trim().length > 0
        ? body.jurisdiction.trim().slice(0, 120)
        : current.jurisdiction;

    const effectiveDate =
      typeof body.effectiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.effectiveDate.trim())
        ? body.effectiveDate.trim()
        : current.effectiveDate;

    const retentionNum = Number(body.dataRetentionDays);
    const dataRetentionDays =
      Number.isFinite(retentionNum) && retentionNum >= 1 && retentionNum <= 3650
        ? Math.round(retentionNum)
        : current.dataRetentionDays;

    const linkedRolePlatformName =
      typeof body.linkedRolePlatformName === 'string' && body.linkedRolePlatformName.trim().length > 0
        ? body.linkedRolePlatformName.trim().slice(0, 50)
        : current.linkedRolePlatformName;

    let linkedRoleMetadata = current.linkedRoleMetadata;
    if (Array.isArray(body.linkedRoleMetadata)) {
      const cleaned = body.linkedRoleMetadata
        .slice(0, 5)
        .filter(
          (item) =>
            item &&
            typeof item.key === 'string' &&
            /^[a-z0-9_]{1,50}$/.test(item.key) &&
            typeof item.name === 'string' &&
            item.name.trim().length > 0
        )
        .map((item) => ({
          key: item.key.trim(),
          name: item.name.trim().slice(0, 100),
          description: (typeof item.description === 'string' ? item.description : '').trim().slice(0, 200),
          type: Number(item.type) >= 1 && Number(item.type) <= 8 ? Number(item.type) : 7,
          defaultValue: typeof item.defaultValue === 'number' ? item.defaultValue : 1,
        }));
      if (cleaned.length > 0) {
        linkedRoleMetadata = cleaned;
      }
    }

    const updated: BotPortalConfig = {
      ...current,
      botName,
      botHandle,
      botDescription,
      supportEmail,
      supportServerUrl,
      jurisdiction,
      effectiveDate,
      dataRetentionDays,
      linkedRolePlatformName,
      linkedRoleMetadata,
    };

    writeConfig(updated);
    res.json({ config: updated });
  });

  app.post('/api/discord/register-metadata', requireAdmin, async (_req, res) => {
    const clientId = process.env.DISCORD_CLIENT_ID?.trim();
    const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
    if (!clientId || !botToken) {
      res.status(503).json({
        error: 'DISCORD_CLIENT_ID and DISCORD_BOT_TOKEN must be configured in Secrets to register metadata.',
      });
      return;
    }

    const config = readConfig();
    const schema = config.linkedRoleMetadata.map((m) => ({
      type: m.type,
      key: m.key,
      name: m.name,
      description: m.description || m.name,
    }));

    try {
      const discordRes = await fetch(
        `https://discord.com/api/v10/applications/${encodeURIComponent(clientId)}/role-connections/metadata`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bot ${botToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(schema),
        }
      );

      if (!discordRes.ok) {
        const text = await discordRes.text();
        res.status(discordRes.status).json({ error: `Discord API rejected metadata update: ${text}` });
        return;
      }

      const registered = await discordRes.json();
      res.json({ registered });
    } catch (err) {
      console.error('Failed to register role connection metadata:', err);
      res.status(500).json({ error: 'Network error while contacting Discord API.' });
    }
  });

  app.get('/api/admin/interactions-log', requireAdmin, (_req, res) => {
    res.json({ entries: interactionLog });
  });

  // Map clean extensionless URLs to their dedicated root HTML files
  const rootHtmlAliases: Record<string, string> = {
    '/': '/index.html',
    '/linked-roles': '/linked-roles.html',
    '/linked-roles/': '/linked-roles.html',
    '/interactions': '/interactions.html',
    '/interactions/': '/interactions.html',
    '/terms': '/terms.html',
    '/terms/': '/terms.html',
    '/privacy': '/privacy.html',
    '/privacy/': '/privacy.html',
  };

  // 6. Vite dev middleware or Production static server
  if (process.env.NODE_ENV !== 'production') {
    app.use((req, _res, next) => {
      if (req.method === 'GET' && rootHtmlAliases[req.path]) {
        const queryIdx = req.url.indexOf('?');
        const query = queryIdx >= 0 ? req.url.slice(queryIdx) : '';
        req.url = `${rootHtmlAliases[req.path]}${query}`;
      }
      next();
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const target = rootHtmlAliases[req.path];
      if (target) {
        res.sendFile(path.join(distDir, target.slice(1)));
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Discord Bot Portal server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
