import { v7 } from 'uuid';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { buildEmptyFlatRoleAggregators } from 'src/engine/metadata-modules/flat-role/utils/build-empty-flat-role-aggregators.util';

export const buildFullAccessFlatRole = ({
  workspaceId,
  ownerFlatApplication,
  isAssignable,
  ...rolePresentation
}: Pick<
  FlatRole,
  'universalIdentifier' | 'label' | 'description' | 'icon' | 'workspaceId'
> & {
  ownerFlatApplication: Pick<FlatApplication, 'id' | 'universalIdentifier'>;
  isAssignable: boolean;
}): FlatRole => {
  const now = new Date().toISOString();

  return {
    id: v7(),
    ...rolePresentation,
    isEditable: false,
    isSystemSideEffect: false,
    canUpdateAllSettings: true,
    canAccessAllTools: true,
    canAccessAllInboxChannels: true,
    canAccessAllApplications: true,
    canReadAllObjectRecords: true,
    canCreateAllObjectRecords: true,
    canUpdateAllObjectRecords: true,
    canSoftDeleteAllObjectRecords: true,
    canDestroyAllObjectRecords: true,
    canBeAssignedToUsers: isAssignable,
    canBeAssignedToAgents: false,
    canBeAssignedToApiKeys: isAssignable,
    canBeAssignedToApplications: false,
    workspaceId,
    createdAt: now,
    updatedAt: now,
    applicationId: ownerFlatApplication.id,
    applicationUniversalIdentifier: ownerFlatApplication.universalIdentifier,
    ...buildEmptyFlatRoleAggregators(),
  };
};
