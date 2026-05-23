import type { RawObservationInput } from '@prm/types';

export type CollectorContext = {
  headless: boolean;
  defaultRegion: string;
  playwrightExecutablePath?: string;
  tiktokCreativeCenterBaseUrl?: string;
  tiktokAuthMode?: 'public' | 'authenticated';
  tiktokRequestProfilePath?: string;
  tiktokUserDataDir?: string;
  tiktokStorageStatePath?: string;
  tiktokLoginTimeoutMs?: number;
  tiktokMaxCards?: number;
};

export type CollectorResult = {
  observations: RawObservationInput[];
  errors: string[];
};
