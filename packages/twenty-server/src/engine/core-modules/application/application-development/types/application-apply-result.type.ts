import { type SyncAction } from 'twenty-shared/metadata';

import { type InstalledApplicationChange } from 'src/engine/core-modules/application/application-manifest/types/installed-application-change.type';

export type ApplicationApplyResult = {
  appliedApplicationChanges: InstalledApplicationChange[];
  appliedActions?: SyncAction[];
  unapprovedUninstalls: InstalledApplicationChange[];
  unapprovedActions: SyncAction[];
};
