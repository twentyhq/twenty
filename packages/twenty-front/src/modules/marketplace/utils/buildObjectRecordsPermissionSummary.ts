import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type RecordAccess } from '@/marketplace/types/RecordAccess';
import { getRecordAccessLabel } from '@/marketplace/utils/getRecordAccessLabel';
import { plural } from '@lingui/core/macro';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { IconAddressBook } from 'twenty-ui/icon';

type ObjectPermissionGroup = {
  access: RecordAccess;
  objectUniversalIdentifiers: string[];
};

const getRecordAccessKey = ({ canRead, canWrite, canDelete }: RecordAccess) =>
  `${canRead ? 'read' : ''}-${canWrite ? 'write' : ''}-${canDelete ? 'delete' : ''}`;

const getAccessBeyondRole = ({
  objectPermission,
  roleAccess,
}: {
  objectPermission: ObjectRecordsPermissionsManifest;
  roleAccess: RecordAccess;
}): RecordAccess => ({
  canRead: (objectPermission.canReadAllRecords ?? false) && !roleAccess.canRead,
  canWrite:
    ((objectPermission.canUpdateAllRecords ?? false) ||
      (objectPermission.canCreateAllRecords ?? false)) &&
    !roleAccess.canWrite,
  canDelete:
    ((objectPermission.canSoftDeleteAllRecords ?? false) ||
      (objectPermission.canDestroyAllRecords ?? false)) &&
    !roleAccess.canDelete,
});

const groupObjectPermissionsByAccess = ({
  defaultRole,
  roleAccess,
}: {
  defaultRole: PermissionSummaryRole;
  roleAccess: RecordAccess;
}): ObjectPermissionGroup[] => {
  const groupsByAccessKey = new Map<string, ObjectPermissionGroup>();

  for (const objectPermission of defaultRole.recordsPermissions.objects ?? []) {
    const access = getAccessBeyondRole({ objectPermission, roleAccess });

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
  roleAccess,
  objectLabelsByUniversalIdentifier,
}: {
  defaultRole: PermissionSummaryRole;
  roleAccess: RecordAccess;
  objectLabelsByUniversalIdentifier: Record<string, string>;
}): PermissionSummaryItem[] =>
  groupObjectPermissionsByAccess({ defaultRole, roleAccess }).flatMap(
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
