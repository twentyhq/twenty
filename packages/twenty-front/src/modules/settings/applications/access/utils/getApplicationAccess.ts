import { APPLICATION_ACCESS_COLUMN_KEYS } from '@/settings/applications/access/constants/ApplicationAccessColumnKeys';
import { APPLICATION_ACCESS_COLUMNS } from '@/settings/applications/access/constants/ApplicationAccessColumns';
import { type ApplicationAccessValues } from '@/settings/applications/access/types/ApplicationAccessValues';
import { type ApplicationGrantRole } from '@/settings/applications/access/types/ApplicationGrantRole';
import { isDefined } from 'twenty-shared/utils';
import { type ApplicationPendingPermissions } from '~/generated-metadata/graphql';

export type ApplicationAccessRow = {
  objectMetadataId: string;
  granted: ApplicationAccessValues;
  requested: ApplicationAccessValues;
};

export type ApplicationAccess = {
  allObjects: {
    granted: ApplicationAccessValues;
    requested: ApplicationAccessValues;
  };
  objects: ApplicationAccessRow[];
};

const buildValues = (
  getValue: (column: keyof typeof APPLICATION_ACCESS_COLUMN_KEYS) => boolean,
): ApplicationAccessValues =>
  Object.fromEntries(
    APPLICATION_ACCESS_COLUMNS.map((column) => [column, getValue(column)]),
  ) as ApplicationAccessValues;

export const getApplicationAccess = ({
  grantRole,
  requestedPermissions,
}: {
  grantRole: ApplicationGrantRole;
  requestedPermissions: ApplicationPendingPermissions | null | undefined;
}): ApplicationAccess => {
  const requestedAllObjects = buildValues(
    (column) =>
      requestedPermissions?.recordsPermissions[
        APPLICATION_ACCESS_COLUMN_KEYS[column].requested
      ] ?? false,
  );

  const objectMetadataIds = [
    ...new Set([
      ...(grantRole.objectPermissions ?? []).map(
        ({ objectMetadataId }) => objectMetadataId,
      ),
      ...(requestedPermissions?.recordsPermissions.objects ?? []).map(
        ({ objectMetadataId }) => objectMetadataId,
      ),
    ]),
  ];

  return {
    allObjects: {
      granted: buildValues(
        (column) =>
          grantRole[APPLICATION_ACCESS_COLUMN_KEYS[column].role] ?? false,
      ),
      requested: requestedAllObjects,
    },
    objects: objectMetadataIds.map((objectMetadataId) => {
      const objectPermission = grantRole.objectPermissions?.find(
        (grantObjectPermission) =>
          grantObjectPermission.objectMetadataId === objectMetadataId,
      );
      const requestedObject =
        requestedPermissions?.recordsPermissions.objects.find(
          (requestedObjectPermissions) =>
            requestedObjectPermissions.objectMetadataId === objectMetadataId,
        );

      return {
        objectMetadataId,
        granted: buildValues(
          (column) =>
            objectPermission?.[
              APPLICATION_ACCESS_COLUMN_KEYS[column].objectPermission
            ] ??
            grantRole[APPLICATION_ACCESS_COLUMN_KEYS[column].role] ??
            false,
        ),
        requested: buildValues((column) =>
          isDefined(requestedObject)
            ? requestedObject[APPLICATION_ACCESS_COLUMN_KEYS[column].requested]
            : requestedAllObjects[column],
        ),
      };
    }),
  };
};
