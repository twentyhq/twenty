import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';

// roleUniversalIdentifiers name roles this application ships; workspaces open the channel to their own roles in Settings
export type InboxChannelManifest = SyncableEntityOptions & {
  name: string;
  icon?: string;
  color?: string;
  roleUniversalIdentifiers?: string[];
};
