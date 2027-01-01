import { type ConditionalEvaluationCurrentRole } from '@/conditional-evaluation/common/types/ConditionalEvaluationCurrentRole';
import { type ConditionalEvaluationCurrentWorkspaceMember } from '@/conditional-evaluation/common/types/ConditionalEvaluationCurrentWorkspaceMember';
import { type ConditionalEvaluationDevice } from '@/conditional-evaluation/common/types/ConditionalEvaluationDevice';

import { type ContextStorePageType } from './ContextStorePageType';
import { type NativePageKey } from './NativePageKey';
import { type ObjectPermissions } from './ObjectPermissions';
import { type ObjectRecord } from './ObjectRecord';
import { type PanePosition } from './PanePosition';

export type CommandMenuCurrentView = {
  id: string;
  universalIdentifier: string | null;
};

export type CommandMenuContextApi = {
  pageType: ContextStorePageType;
  isInSidePanel: boolean;
  isInSplitView: boolean;
  panePosition: PanePosition | null;
  isDashboardPageLayoutInEditMode: boolean;
  isLayoutCustomizationModeEnabled: boolean;
  favoriteRecordIds: string[];
  isSelectAll: boolean;
  hasAnySoftDeleteFilterOnView: boolean;
  numberOfSelectedRecords: number;
  objectPermissions: ObjectPermissions & { objectMetadataId: string };
  selectedRecords: ObjectRecord[];
  currentRecord: ObjectRecord | null;
  currentRole: ConditionalEvaluationCurrentRole;
  currentWorkspaceMember: ConditionalEvaluationCurrentWorkspaceMember;
  device: ConditionalEvaluationDevice;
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
