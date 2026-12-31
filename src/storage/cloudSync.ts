import { AppSettings, ProgressState } from '../core/types';

export type CloudProviderId = 'local_file' | 'github_gist' | 'google_drive';

export interface CloudBackupPayload {
  app: 'SwaraVadana';
  schemaVersion: number;
  updatedAt: string;
  progress: ProgressState;
  settings: AppSettings;
}

export interface CloudBackupProvider {
  id: CloudProviderId;
  label: string;
  configured: boolean;
  save(payload: CloudBackupPayload): Promise<{ id?: string; message: string }>;
  load(): Promise<CloudBackupPayload | null>;
}

const GIST_CONFIG_KEY = 'swaravadana.gist.config.v1';
const GIST_FILENAME = 'swaravadana-backup.json';

export interface GistConfig {
  token: string;
  gistId: string;
}

export function loadGistConfig(): GistConfig {
  try {
    const raw = localStorage.getItem(GIST_CONFIG_KEY);
    if (!raw) return { token: '', gistId: '' };
    const parsed = JSON.parse(raw) as Partial<GistConfig>;
    return {
      token: parsed.token ?? '',
      gistId: parsed.gistId ?? '',
    };
  } catch {
    return { token: '', gistId: '' };
  }
}

export function saveGistConfig(config: GistConfig): void {
  try {
    localStorage.setItem(GIST_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Real GitHub Gist backup provider (uses a private gist with a user-supplied PAT).
 */
export function createGitHubGistProvider(config: GistConfig): CloudBackupProvider {
  return {
    id: 'github_gist',
    label: 'GitHub Gist Sync',
    configured: Boolean(config.token.trim()),

    async save(payload: CloudBackupPayload) {
      const token = config.token.trim();
      if (!token) throw new Error('Add a GitHub Personal Access Token (gist scope) first.');

      const content = JSON.stringify(payload, null, 2);
      const isUpdate = Boolean(config.gistId.trim());
      const url = isUpdate
        ? `https://api.github.com/gists/${encodeURIComponent(config.gistId.trim())}`
        : 'https://api.github.com/gists';

      const res = await fetch(url, {
        method: isUpdate ? 'PATCH' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          description: 'SwaraVadana local practice backup',
          public: false,
          files: {
            [GIST_FILENAME]: { content },
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`GitHub sync failed (${res.status}): ${errText.slice(0, 140)}`);
      }

      const data = (await res.json()) as { id?: string };
      if (data.id && data.id !== config.gistId) {
        saveGistConfig({ token, gistId: data.id });
      }
      return {
        id: data.id,
        message: isUpdate
          ? 'Updated private GitHub Gist backup!'
          : `Created private Gist backup (${data.id ?? ''})!`,
      };
    },

    async load() {
      const token = config.token.trim();
      const gistId = config.gistId.trim();
      if (!token || !gistId) {
        throw new Error('Both GitHub Token and Gist ID are required to pull a backup.');
      }

      const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
        },
      });

      if (!res.ok) {
        throw new Error(`Failed to fetch Gist (${res.status}). Check Token & Gist ID.`);
      }

      const data = (await res.json()) as {
        files?: Record<string, { content?: string }>;
      };
      const fileContent = data.files?.[GIST_FILENAME]?.content;
      if (!fileContent) {
        throw new Error(`File "${GIST_FILENAME}" not found inside this Gist.`);
      }

      const parsed = JSON.parse(fileContent) as CloudBackupPayload;
      if (parsed?.app !== 'SwaraVadana' || !parsed.progress) {
        throw new Error('Backup format inside Gist is invalid.');
      }
      return parsed;
    },
  };
}
