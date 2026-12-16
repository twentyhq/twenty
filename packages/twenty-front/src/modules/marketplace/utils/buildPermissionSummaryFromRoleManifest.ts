import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { type RecordAccess } from '@/marketplace/types/RecordAccess';
import { buildObjectRecordsPermissionSummary } from '@/marketplace/utils/buildObjectRecordsPermissionSummary';
import { buildPermissionFlagSummary } from '@/marketplace/utils/buildPermissionFlagSummary';
import { getRecordAccessLabel } from '@/marketplace/utils/getRecordAccessLabel';
import { t } from '@lingui/core/macro';
import { inboxChannelPermissionSchema } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import {
  IconAddressBook,
  IconHash,
  IconSettings,
  IconTool,
} from 'twenty-ui/icon';

type BuildPermissionSummaryOptions = {
  defaultRole: PermissionSummaryRole;
  objectLabelsByUniversalIdentifier?: Record<string, string>;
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
  objectLabelsByUniversalIdentifier = {},
  appObjectUniversalIdentifiers = new Set(),
}: BuildPermissionSummaryOptions): PermissionSummaryItem[] => {
  const roleAccess = getRoleAccess(defaultRole);
  const canAccessAllInboxChannels =
    inboxChannelPermissionSchema.parse(defaultRole);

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

  const permissionFlagUniversalIdentifiers =
    defaultRole.permissionFlagUniversalIdentifiers ?? [];

  return [
    ...(isDefined(allRecordsLabel)
      ? [{ Icon: IconAddressBook, label: allRecordsLabel }]
      : []),
    ...buildObjectRecordsPermissionSummary({
      defaultRole: roleWithoutAppObjectPermissions,
      objectLabelsByUniversalIdentifier,
    }),
    ...buildPermissionFlagSummary(
      permissionFlagUniversalIdentifiers.filter(
        (flag) => flag === SystemPermissionFlag.DATA_MODEL,
      ),
    ),
    ...(defaultRole.canUpdateAllSettings
      ? [{ Icon: IconSettings, label: t`Update all workspace settings` }]
      : []),
    ...(defaultRole.canAccessAllTools
      ? [{ Icon: IconTool, label: t`Use all tools` }]
      : []),
    ...(canAccessAllInboxChannels
      ? [{ Icon: IconHash, label: t`Read and reply in all channels` }]
      : []),
    ...buildPermissionFlagSummary(
      permissionFlagUniversalIdentifiers.filter(
        (flag) => flag !== SystemPermissionFlag.DATA_MODEL,
      ),
    ),
  ];
};
