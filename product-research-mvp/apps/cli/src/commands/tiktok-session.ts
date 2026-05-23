import type { Env } from '@prm/config';
import { existsSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';

const DEFAULT_TIKTOK_AUTH_ROOT = '.auth/tiktok';
const DEFAULT_TIKTOK_USER_DATA_DIR = `${DEFAULT_TIKTOK_AUTH_ROOT}/user-data`;
const DEFAULT_TIKTOK_STORAGE_STATE_PATH = `${DEFAULT_TIKTOK_AUTH_ROOT}/storage-state.json`;
const DEFAULT_TIKTOK_REQUEST_PROFILE_PATH = `${DEFAULT_TIKTOK_AUTH_ROOT}/top-ads-request-profile.json`;

export type ResolvedTikTokSession = {
  authMode: 'public' | 'authenticated';
  requestProfilePath: string;
  storageStatePath: string;
  userDataDir: string;
};

export function resolveTikTokSession(env: Env): ResolvedTikTokSession {
  const userDataDir = resolveCliPath(env.TIKTOK_USER_DATA_DIR ?? DEFAULT_TIKTOK_USER_DATA_DIR);
  const storageStatePath = resolveCliPath(
    env.TIKTOK_STORAGE_STATE_PATH ?? DEFAULT_TIKTOK_STORAGE_STATE_PATH,
  );
  const requestProfilePath = resolveCliPath(DEFAULT_TIKTOK_REQUEST_PROFILE_PATH);
  const persistedSessionExists =
    existsSync(storageStatePath) || directoryHasEntries(userDataDir);

  return {
    authMode: env.TIKTOK_AUTH_MODE ?? (persistedSessionExists ? 'authenticated' : 'public'),
    requestProfilePath,
    storageStatePath,
    userDataDir,
  };
}

export function ensureTikTokSessionPaths(session: ResolvedTikTokSession): void {
  mkdirSync(session.userDataDir, { recursive: true });
  mkdirSync(dirname(session.requestProfilePath), { recursive: true });
  mkdirSync(dirname(session.storageStatePath), { recursive: true });
}

function resolveCliPath(pathValue: string): string {
  return isAbsolute(pathValue) ? pathValue : resolve(process.cwd(), pathValue);
}

function directoryHasEntries(pathValue: string): boolean {
  if (!existsSync(pathValue)) return false;

  try {
    return readdirSync(pathValue).length > 0;
  } catch {
    return false;
  }
}
