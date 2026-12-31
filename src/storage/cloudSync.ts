import { AppSettings, ProgressState } from '../core/types';

export type CloudProviderId = 'local_file' | 'github_gist' | 'google_drive';

export interface CloudBackupPayload {
  app: 'SwaraVadana';
  schemaVersion: number;
  updatedAt: string;
  progress: ProgressState;
  settings: AppSettings;
}

/**
 * Provider-agnostic backup interface so GitHub Gist or Google Drive AppData sync
 * can be wired in later without touching any UI or lesson components.
 */
export interface CloudBackupProvider {
  id: CloudProviderId;
  label: string;
  configured: boolean;
  save(payload: CloudBackupPayload): Promise<void>;
  load(): Promise<CloudBackupPayload | null>;
}

export const CLOUD_PROVIDER_ROADMAP: Array<{
  id: CloudProviderId;
  label: string;
  status: string;
  note: string;
}> = [
  {
    id: 'local_file',
    label: 'Local JSON Backup',
    status: 'Active',
    note: 'Export & import your progress JSON anytime from Settings.',
  },
  {
    id: 'github_gist',
    label: 'GitHub Gist Sync',
    status: 'Adapter Ready',
    note: 'Connect a personal access token (gist scope) to sync to a private gist.',
  },
  {
    id: 'google_drive',
    label: 'Google Drive AppData',
    status: 'Adapter Ready',
    note: 'Connect OAuth Drive AppData scope for automatic cross-device backup.',
  },
];
