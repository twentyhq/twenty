import { type LegacyCompliantRoleManifest } from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type ApplicationPendingPermissions } from '~/generated-metadata/graphql';

// The permission summary shows creating as writing, so a pending create alone still gets a line
export const buildRoleManifestFromApplicationPendingPermissions = (
  pendingPermissions: Omit<ApplicationPendingPermissions, '__typename'>,
): LegacyCompliantRoleManifest => ({
  universalIdentifier: 'pending-permissions',
  label: doNotTranslate('Pending permissions'),
  canReadAllObjectRecords: pendingPermissions.canReadAllObjectRecords,
  canUpdateAllObjectRecords:
    pendingPermissions.canUpdateAllObjectRecords ||
    pendingPermissions.canCreateAllObjectRecords,
  canSoftDeleteAllObjectRecords:
    pendingPermissions.canSoftDeleteAllObjectRecords,
  canDestroyAllObjectRecords: pendingPermissions.canDestroyAllObjectRecords,
  canUpdateAllSettings: pendingPermissions.canUpdateAllSettings,
  canAccessAllTools: pendingPermissions.canAccessAllTools,
  canAccessAllAgentChatChannels:
    pendingPermissions.canAccessAllAgentChatChannels,
  objectPermissions: pendingPermissions.objectPermissions.map(
    (objectPermission) => ({
      objectUniversalIdentifier: objectPermission.objectUniversalIdentifier,
      canReadObjectRecords: objectPermission.canReadObjectRecords,
      canUpdateObjectRecords:
        objectPermission.canUpdateObjectRecords ||
        objectPermission.canCreateObjectRecords,
      canSoftDeleteObjectRecords: objectPermission.canSoftDeleteObjectRecords,
      canDestroyObjectRecords: objectPermission.canDestroyObjectRecords,
    }),
  ),
  permissionFlagUniversalIdentifiers:
    pendingPermissions.permissionFlagUniversalIdentifiers,
});
