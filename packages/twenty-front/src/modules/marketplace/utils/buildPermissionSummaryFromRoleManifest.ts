import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { type RecordAccess } from '@/marketplace/types/RecordAccess';
import { buildApplicationPermissionSummary } from '@/marketplace/utils/buildApplicationPermissionSummary';
import { buildObjectRecordsPermissionSummary } from '@/marketplace/utils/buildObjectRecordsPermissionSummary';
import { buildPermissionFlagSummary } from '@/marketplace/utils/buildPermissionFlagSummary';
import { getRecordAccessLabel } from '@/marketplace/utils/getRecordAccessLabel';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  IconAddressBook,
  IconHash,
  IconSettings,
  IconTool,
} from 'twenty-ui/icon';

type BuildPermissionSummaryOptions = {
  defaultRole: PermissionSummaryRole;
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  objectLabelsByUniversalIdentifier?: Record<string, string>;
  applicationNamesByUniversalIdentifier?: Record<string, string>;
  appObjectUniversalIdentifiers?: ReadonlySet<string>;
};

const getRoleAccess = ({
  recordsPermissions,
}: PermissionSummaryRole): RecordAccess => ({
  canRead: recordsPermissions.canReadAllRecords ?? false,
  canWrite:
    (recordsPermissions.canUpdateAllRecords ?? false) ||
    (recordsPermissions.canCreateAllRecords ?? false),
  canDelete:
    (recordsPermissions.canSoftDeleteAllRecords ?? false) ||
    (recordsPermissions.canDestroyAllRecords ?? false),
});

export const buildPermissionSummaryFromRoleManifest = ({
  defaultRole,
  permissionFlags,
  objectLabelsByUniversalIdentifier = {},
  applicationNamesByUniversalIdentifier = {},
  appObjectUniversalIdentifiers = new Set(),
}: BuildPermissionSummaryOptions): PermissionSummaryItem[] => {
  const roleAccess = getRoleAccess(defaultRole);

  const roleWithoutAppObjectPermissions: PermissionSummaryRole = {
    ...defaultRole,
    recordsPermissions: {
      ...defaultRole.recordsPermissions,
      objects: (defaultRole.recordsPermissions.objects ?? []).filter(
        ({ objectUniversalIdentifier }) =>
          !appObjectUniversalIdentifiers.has(objectUniversalIdentifier),
      ),
    },
  };

  const allRecordsLabel = getRecordAccessLabel({
    access: roleAccess,
    target: t`all records`,
  });

  return [
    ...(isDefined(allRecordsLabel)
      ? [{ Icon: IconAddressBook, label: allRecordsLabel }]
      : []),
    ...buildObjectRecordsPermissionSummary({
      defaultRole: roleWithoutAppObjectPermissions,
      objectLabelsByUniversalIdentifier,
    }),
    ...(defaultRole.canUpdateAllSettings
      ? [{ Icon: IconSettings, label: t`Update all workspace settings` }]
      : []),
    ...(defaultRole.canAccessAllTools
      ? [{ Icon: IconTool, label: t`Use all tools` }]
      : []),
    ...(defaultRole.canAccessAllInboxChannels
      ? [{ Icon: IconHash, label: t`Read and reply in all channels` }]
      : []),
    ...buildApplicationPermissionSummary({
      defaultRole,
      applicationNamesByUniversalIdentifier,
    }),
    ...buildPermissionFlagSummary({
      requestedUniversalIdentifiers:
        defaultRole.permissionFlagUniversalIdentifiers ?? [],
      permissionFlags,
    }),
  ];
};
