import { Lock, RefreshCw, Save, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import type { BotPortalConfig, PortalEnvReadiness } from '../types/portal.ts';
import { resolveAppPath } from '../utils/paths.ts';

interface OwnerDrawerProps {
  open: boolean;
  onClose: () => void;
  config: BotPortalConfig;
  env: PortalEnvReadiness;
  adminToken: string | null;
  onAuthenticated: (token: string, updatedEnv?: PortalEnvReadiness) => void;
  onLogout: () => void;
  onConfigUpdated: (config: BotPortalConfig) => void;
}

export function OwnerDrawer({
  open,
  onClose,
  config,
  env,
  adminToken,
  onAuthenticated,
  onLogout,
  onConfigUpdated,
}: OwnerDrawerProps) {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [form, setForm] = useState<BotPortalConfig>(config);
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    setForm(config);
  }, [config, open]);

  if (!open) return null;

  const needsFirstRunClaim = !env.hasAdminPasscodeEnv && !env.hasAdminClaimed;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (needsFirstRunClaim && passcode !== confirmPasscode) {
      setAuthError('Passcodes do not match.');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = resolveAppPath(needsFirstRunClaim ? '/api/admin/claim' : '/api/admin/login');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      onAuthenticated(data.token, data.env);
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaveLoading(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      const res = await fetch(resolveAppPath('/api/admin/config'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          onLogout();
        }
        setSaveError(data.error || 'Could not save settings.');
        return;
      }
      onConfigUpdated(data.config);
      setSaveMessage('Bot profile and legal documents updated.');
    } catch {
      setSaveError('Network error while saving configuration.');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleRegisterMetadata = async () => {
    if (!adminToken) return;
    setSyncLoading(true);
    setSyncMessage(null);
    setSaveError(null);
    try {
      const res = await fetch(resolveAppPath('/api/discord/register-metadata'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.error || 'Failed to register metadata with Discord.');
        return;
      }
      setSyncMessage('Linked Role metadata schema registered with Discord.');
    } catch {
      setSaveError('Network error while contacting Discord.');
    } finally {
      setSyncLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-drawer-title"
    >
      <div className="w-full max-w-lg h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 id="owner-drawer-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Bot &amp; Legal Profile Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings panel"
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!adminToken ? (
            <form onSubmit={handleAuthSubmit} className="space-y-5">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  <span>{needsFirstRunClaim ? 'Claim Owner Passcode' : 'Owner Sign In'}</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {needsFirstRunClaim
                    ? 'Set a passcode (minimum 8 characters) to protect edits to your public Terms of Service, Privacy Policy, and Linked Roles configuration. You can also set ADMIN_PASSCODE in Secrets.'
                    : 'Enter your owner passcode to edit bot identity, legal contact details, and Discord role metadata.'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="owner-passcode"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {needsFirstRunClaim ? 'Choose Owner Passcode' : 'Owner Passcode'}
                </label>
                <input
                  id="owner-passcode"
                  type="password"
                  required
                  minLength={needsFirstRunClaim ? 8 : 1}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
                />
              </div>

              {needsFirstRunClaim && (
                <div>
                  <label
                    htmlFor="owner-passcode-confirm"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Confirm Passcode
                  </label>
                  <input
                    id="owner-passcode-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-indigo-600"
                  />
                </div>
              )}

              {authError && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full px-4 py-2.5 text-sm font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Verifying...'
                  : needsFirstRunClaim
                    ? 'Claim Owner Access'
                    : 'Unlock Settings'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSaveConfig} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Discord Bot Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.botName}
                    onChange={(e) => setForm({ ...form, botName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Bot Handle / Tag
                  </label>
                  <input
                    type="text"
                    required
                    value={form.botHandle}
                    onChange={(e) => setForm({ ...form, botHandle: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Bot Purpose Summary
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.botDescription}
                  onChange={(e) => setForm({ ...form, botDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Support / Privacy Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.supportEmail}
                    onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Support Server Invite URL
                  </label>
                  <input
                    type="url"
                    required
                    value={form.supportServerUrl}
                    onChange={(e) => setForm({ ...form, supportServerUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Effective Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.effectiveDate}
                    onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Retention (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    required
                    value={form.dataRetentionDays}
                    onChange={(e) => setForm({ ...form, dataRetentionDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Role Platform Label
                  </label>
                  <input
                    type="text"
                    required
                    value={form.linkedRolePlatformName}
                    onChange={(e) => setForm({ ...form, linkedRolePlatformName: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Governing Jurisdiction (Terms of Service)
                </label>
                <input
                  type="text"
                  required
                  value={form.jurisdiction}
                  onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              {saveError && (
                <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                  {saveError}
                </p>
              )}
              {saveMessage && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400">{saveMessage}</p>
              )}
              {syncMessage && (
                <p className="text-sm text-emerald-700 dark:text-emerald-400">{syncMessage}</p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{saveLoading ? 'Saving...' : 'Save Changes'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRegisterMetadata}
                  disabled={syncLoading || !env.hasClientId || !env.hasBotToken}
                  title={
                    !env.hasClientId || !env.hasBotToken
                      ? 'Configure DISCORD_CLIENT_ID and DISCORD_BOT_TOKEN in Secrets first'
                      : 'Push Linked Role metadata schema to Discord'
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${syncLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>Sync Role Schema</span>
                </button>

                <button
                  type="button"
                  onClick={onLogout}
                  className="ml-auto text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 underline cursor-pointer"
                >
                  Lock
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
