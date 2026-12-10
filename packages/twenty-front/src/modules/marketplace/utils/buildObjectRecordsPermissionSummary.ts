import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type RecordAccess } from '@/marketplace/types/RecordAccess';
import { getRecordAccessLabel } from '@/marketplace/utils/getRecordAccessLabel';
import { plural } from '@lingui/core/macro';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { type AllRecordsPermissionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { IconAddressBook } from 'twenty-ui/icon';

type ObjectPermissionGroup = {
  access: RecordAccess;
  objectUniversalIdentifiers: string[];
};

const getRecordAccessKey = ({ canRead, canWrite, canDelete }: RecordAccess) =>
  `${canRead ? 'read' : ''}-${canWrite ? 'write' : ''}-${canDelete ? 'delete' : ''}`;

type AllRecordsPermissions = Pick<
  AllRecordsPermissionsManifest,
  | 'canReadAllRecords'
  | 'canCreateAllRecords'
  | 'canUpdateAllRecords'
  | 'canSoftDeleteAllRecords'
  | 'canDestroyAllRecords'
>;

const isAddedBeyondAllRecords = ({
  objectPermission,
  allRecordsPermissions,
  permission,
}: {
  objectPermission: AllRecordsPermissions;
  allRecordsPermissions: AllRecordsPermissions;
  permission: keyof AllRecordsPermissions;
}) =>
  (objectPermission[permission] ?? false) &&
  !(allRecordsPermissions[permission] ?? false);

const getAccessBeyondAllRecords = ({
  objectPermission,
  allRecordsPermissions,
}: {
  objectPermission: AllRecordsPermissions;
  allRecordsPermissions: AllRecordsPermissions;
}): RecordAccess => {
  const isAdded = (permission: keyof AllRecordsPermissions) =>
    isAddedBeyondAllRecords({
      objectPermission,
      allRecordsPermissions,
      permission,
    });

  return {
    canRead: isAdded('canReadAllRecords'),
    canWrite: isAdded('canUpdateAllRecords') || isAdded('canCreateAllRecords'),
    canDelete:
      isAdded('canSoftDeleteAllRecords') || isAdded('canDestroyAllRecords'),
  };
};

const groupObjectPermissionsByAccess = (
  defaultRole: PermissionSummaryRole,
): ObjectPermissionGroup[] => {
  const groupsByAccessKey = new Map<string, ObjectPermissionGroup>();

  for (const objectPermission of defaultRole.recordsPermissions.objects ?? []) {
    const access = getAccessBeyondAllRecords({
      objectPermission,
      allRecordsPermissions: defaultRole.recordsPermissions,
    });

    if (!access.canRead && !access.canWrite && !access.canDelete) {
      continue;
    }

    const accessKey = getRecordAccessKey(access);
    const group = groupsByAccessKey.get(accessKey) ?? {
      access,
      objectUniversalIdentifiers: [],
    };

    if (
      !group.objectUniversalIdentifiers.includes(
        objectPermission.objectUniversalIdentifier,
      )
    ) {
      group.objectUniversalIdentifiers.push(
        objectPermission.objectUniversalIdentifier,
      );
    }

    groupsByAccessKey.set(accessKey, group);
  }

  return Array.from(groupsByAccessKey.values());
};

export const buildObjectRecordsPermissionSummary = ({
  defaultRole,
  objectLabelsByUniversalIdentifier,
}: {
  defaultRole: PermissionSummaryRole;
  objectLabelsByUniversalIdentifier: Record<string, string>;
}): PermissionSummaryItem[] =>
  groupObjectPermissionsByAccess(defaultRole).flatMap(
    ({ access, objectUniversalIdentifiers }) => {
      const label = getRecordAccessLabel({
        access,
        target: plural(objectUniversalIdentifiers.length, {
          one: '# object',
          other: '# objects',
        }),
      });

      if (!isDefined(label)) {
        return [];
      }

      const resolvedLabels = objectUniversalIdentifiers
        .filter((objectUniversalIdentifier) =>
          Object.hasOwn(
            objectLabelsByUniversalIdentifier,
            objectUniversalIdentifier,
          ),
        )
        .map(
          (objectUniversalIdentifier) =>
            objectLabelsByUniversalIdentifier[objectUniversalIdentifier],
        );

      if (resolvedLabels.length === 0) {
        return [{ Icon: IconAddressBook, label }];
      }

      const unresolvedCount =
        objectUniversalIdentifiers.length - resolvedLabels.length;

      const detailsTitle =
        getRecordAccessLabel({
          access,
          target: plural(objectUniversalIdentifiers.length, {
            one: '# object record:',
            other: '# object records:',
          }),
        }) ?? label;

      const detailsItems = [
        ...resolvedLabels,
        ...(unresolvedCount > 0
          ? [
              plural(unresolvedCount, {
                one: '# other object',
                other: '# other objects',
              }),
            ]
          : []),
      ];

      return [
        {
          Icon: IconAddressBook,
          label,
          details: { title: detailsTitle, items: detailsItems },
        },
      ];
    },
  );
