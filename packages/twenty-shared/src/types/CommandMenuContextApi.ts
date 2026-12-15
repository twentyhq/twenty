import { type ContextStorePageType } from './ContextStorePageType';
import { type NativePageKey } from './NativePageKey';
import { type ObjectPermissions } from './ObjectPermissions';
import { type ObjectRecord } from './ObjectRecord';
import { type ViewPresetFilter } from './ViewPresetFilter';

export type CommandMenuCurrentView = {
  id: string;
  universalIdentifier: string | null;
  presetFilter: `${ViewPresetFilter}` | null;
};

export type CommandMenuContextApi = {
  pageType: ContextStorePageType;
  isInSidePanel: boolean;
  isDashboardPageLayoutInEditMode: boolean;
  isLayoutCustomizationModeEnabled: boolean;
  favoriteRecordIds: string[];
  isSelectAll: boolean;
  hasAnySoftDeleteFilterOnView: boolean;
  numberOfSelectedRecords: number;
  objectPermissions: ObjectPermissions & { objectMetadataId: string };
  selectedRecords: ObjectRecord[];
  featureFlags: Record<string, boolean>;
  permissionFlags: Record<string, boolean>;
  targetObjectReadPermissions: Record<string, boolean>;
  targetObjectWritePermissions: Record<string, boolean>;
  canImpersonate: boolean;
  canAccessFullAdminPanel: boolean;
  objectMetadataItem: Record<string, unknown>;
  objectMetadataLabel: string;
  nativePageKey: NativePageKey | null;
  // TODO(@thomtrp): remove once published app expressions use nativePageKey
  coreObjectName: 'workflow' | null;
  currentView: CommandMenuCurrentView | null;
};
