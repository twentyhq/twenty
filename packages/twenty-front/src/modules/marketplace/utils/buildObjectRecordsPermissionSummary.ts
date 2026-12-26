import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { type RecordAccess } from '@/marketplace/types/RecordAccess';
import { getRecordAccessLabel } from '@/marketplace/utils/getRecordAccessLabel';
import { plural } from '@lingui/core/macro';
import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import {
  getEffectiveObjectGrants,
  type RecordsPermissions,
  resolveEffectiveGrants,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { IconAddressBook } from 'twenty-ui/icon';

type ObjectPermissionGroup = {
  access: RecordAccess;
  objectUniversalIdentifiers: string[];
};

const getRecordAccessKey = ({ canRead, canWrite, canDelete }: RecordAccess) =>
  `${canRead ? 'read' : ''}-${canWrite ? 'write' : ''}-${canDelete ? 'delete' : ''}`;

type AllRecordsPermissions = Pick<
  RecordsPermissions,
  | 'canReadAllRecords'
  | 'canCreateAllRecords'
  | 'canUpdateAllRecords'
  | 'canSoftDeleteAllRecords'
  | 'canDestroyAllRecords'
>;

const getAccessBeyondAllRecords = ({
  objectRecordsPermissions,
  allRecordsPermissions,
}: {
  objectRecordsPermissions: AllRecordsPermissions;
  allRecordsPermissions: AllRecordsPermissions;
}): RecordAccess => {
  const isAdded = (permission: keyof AllRecordsPermissions) =>
    objectRecordsPermissions[permission] && !allRecordsPermissions[permission];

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
  const effectiveGrants = resolveEffectiveGrants({ grants: defaultRole });

  for (const objectUniversalIdentifier of Object.keys(
    effectiveGrants.objectGrantsByUniversalIdentifier,
  )) {
    const { reachableRecordsPermissions } = getEffectiveObjectGrants({
      effectiveGrants,
      objectUniversalIdentifier,
    });
    const access = getAccessBeyondAllRecords({
      objectRecordsPermissions: reachableRecordsPermissions,
      allRecordsPermissions: effectiveGrants.recordsPermissions,
    });

    if (!access.canRead && !access.canWrite && !access.canDelete) {
      continue;
    }

    const accessKey = getRecordAccessKey(access);
    const group = groupsByAccessKey.get(accessKey) ?? {
      access,
      objectUniversalIdentifiers: [],
    };

    group.objectUniversalIdentifiers.push(objectUniversalIdentifier);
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
