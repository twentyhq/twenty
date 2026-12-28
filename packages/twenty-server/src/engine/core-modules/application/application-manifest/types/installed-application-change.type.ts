import { type ApplicationCapability } from 'twenty-shared/application';
import { type IframeMediaPermission } from 'twenty-shared/types';

import { type InstalledApplicationChangeType } from 'src/engine/core-modules/application/enums/installed-application-change-type.enum';

export type InstalledApplicationChange = {
  type: InstalledApplicationChangeType;
  universalIdentifier: string;
  name: string;
  currentVersion: string | null;
  targetVersion: string | null;
  requestedCapabilities: ApplicationCapability[];
  requestedIframeMediaPermissions: IframeMediaPermission[];
};
