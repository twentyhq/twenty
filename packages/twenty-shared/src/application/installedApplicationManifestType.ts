import { type INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION } from '@/application/constants/InstalledApplicationAutoUpgradeVersion';
import { type SyncableEntityOptions } from '@/application/syncableEntityOptionsType';

// Workspace inventory, sent next to the manifest and never inside it; the name is a label, never compared
export type InstalledApplicationManifest = SyncableEntityOptions & {
  name?: string;
  // An exact version turns auto-upgrade off; no version leaves the setting alone
  version?:
    | typeof INSTALLED_APPLICATION_AUTO_UPGRADE_VERSION
    | (string & Record<never, never>);
};
