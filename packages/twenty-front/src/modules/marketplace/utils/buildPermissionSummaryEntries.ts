import {
  type AllRecordsPermissionsManifest,
  getInboxChannelPermission,
} from 'twenty-shared/application';
import {
  PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { type PermissionSummaryEntry } from '@/marketplace/types/PermissionSummaryEntry';
import { type PermissionSummaryRecordAccess } from '@/marketplace/types/PermissionSummaryRecordAccess';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { type PermissionSummarySetting } from '@/marketplace/types/PermissionSummarySetting';

type AllRecordsPermissions = Pick<
  AllRecordsPermissionsManifest,
  | 'canReadAllRecords'
  | 'canCreateAllRecords'
  | 'canUpdateAllRecords'
  | 'canSoftDeleteAllRecords'
  | 'canDestroyAllRecords'
>;

const getGrantedSettings = (
  role: PermissionSummaryRole,
): PermissionSummarySetting[] => {
  const settingGrants: [PermissionSummarySetting, boolean | undefined][] = [
    ['canUpdateAllSettings', role.canUpdateAllSettings],
    ['canAccessAllTools', role.canAccessAllTools],
    ['canAccessAllInboxChannels', getInboxChannelPermission(role)],
  ];

  return settingGrants
    .filter(([, isGranted]) => isGranted)
    .map(([setting]) => setting);
};

const hasAccess = ({
  canRead,
  canWrite,
  canDelete,
}: PermissionSummaryRecordAccess) => canRead || canWrite || canDelete;

const getAccess = (
  isGranted: (permission: keyof AllRecordsPermissions) => boolean,
): PermissionSummaryRecordAccess => ({
  canRead: isGranted('canReadAllRecords'),
  canWrite:
    isGranted('canUpdateAllRecords') || isGranted('canCreateAllRecords'),
  canDelete:
    isGranted('canSoftDeleteAllRecords') || isGranted('canDestroyAllRecords'),
});

const getAccessKey = ({
  canRead,
  canWrite,
  canDelete,
}: PermissionSummaryRecordAccess) => `${canRead}-${canWrite}-${canDelete}`;

const buildObjectsEntries = ({
  recordsPermissions,
  appObjectUniversalIdentifiers,
}: {
  recordsPermissions: PermissionSummaryRole['recordsPermissions'];
  appObjectUniversalIdentifiers: ReadonlySet<string>;
}): PermissionSummaryEntry[] => {
  const entriesByAccessKey = new Map<
    string,
    Extract<PermissionSummaryEntry, { type: 'objects' }>
  >();

  for (const objectPermission of recordsPermissions.objects ?? []) {
    const { objectUniversalIdentifier } = objectPermission;

    if (appObjectUniversalIdentifiers.has(objectUniversalIdentifier)) {
      continue;
    }

    const access = getAccess(
      (permission) =>
        (objectPermission[permission] ?? false) &&
        !(recordsPermissions[permission] ?? false),
    );

    if (!hasAccess(access)) {
      continue;
    }

    const accessKey = getAccessKey(access);
    const entry = entriesByAccessKey.get(accessKey) ?? {
      type: 'objects',
      access,
      objectUniversalIdentifiers: [],
    };

    if (!entry.objectUniversalIdentifiers.includes(objectUniversalIdentifier)) {
      entry.objectUniversalIdentifiers.push(objectUniversalIdentifier);
    }

    entriesByAccessKey.set(accessKey, entry);
  }

  return Array.from(entriesByAccessKey.values());
};

const buildPermissionFlagEntries = (
  permissionFlagUniversalIdentifiers: string[],
): PermissionSummaryEntry[] =>
  Array.from(new Set(permissionFlagUniversalIdentifiers))
    .filter((permissionFlagUniversalIdentifier) =>
      PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER.has(
        permissionFlagUniversalIdentifier,
      ),
    )
    .map((permissionFlagUniversalIdentifier) => ({
      type: 'permissionFlag',
      permissionFlagUniversalIdentifier,
    }));

export const buildPermissionSummaryEntries = (
  role: PermissionSummaryRole,
  {
    appObjectUniversalIdentifiers = new Set(),
  }: { appObjectUniversalIdentifiers?: ReadonlySet<string> } = {},
): PermissionSummaryEntry[] => {
  const allRecordsAccess = getAccess(
    (permission) => role.recordsPermissions[permission] ?? false,
  );
  const permissionFlagUniversalIdentifiers =
    role.permissionFlagUniversalIdentifiers ?? [];

  const allRecordsEntries: PermissionSummaryEntry[] = hasAccess(
    allRecordsAccess,
  )
    ? [{ type: 'allRecords', access: allRecordsAccess }]
    : [];

  const settingEntries: PermissionSummaryEntry[] = getGrantedSettings(role).map(
    (setting) => ({ type: 'setting', setting }),
  );

  return [
    ...allRecordsEntries,
    ...buildObjectsEntries({
      recordsPermissions: role.recordsPermissions,
      appObjectUniversalIdentifiers,
    }),
    ...buildPermissionFlagEntries(
      permissionFlagUniversalIdentifiers.filter(
        (flag) => flag === SystemPermissionFlag.DATA_MODEL,
      ),
    ),
    ...settingEntries,
    ...buildPermissionFlagEntries(
      permissionFlagUniversalIdentifiers.filter(
        (flag) => flag !== SystemPermissionFlag.DATA_MODEL,
      ),
    ),
  ];
};
