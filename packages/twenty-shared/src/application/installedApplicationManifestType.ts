import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';

// Only the workspace custom application can declare these; the name is a label, never compared
export type InstalledApplicationManifest = SyncableEntityOptions & {
  name?: string;
  version?: string;
};
