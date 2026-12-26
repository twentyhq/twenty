import { msg } from '@lingui/core/macro';
import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { isFieldRestrictableOnRowLevelPermissionRule } from 'src/engine/metadata-modules/object-permission/utils/is-field-restrictable-on-row-level-permission-rule.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';

const WRITE_RECORDS_PERMISSION_KEYS = [
  'canUpdateAllRecords',
  'canSoftDeleteAllRecords',
  'canDestroyAllRecords',
] as const;

const hasDuplicates = (values: string[]) =>
  new Set(values).size !== values.length;

export const validateRoleDocumentOrThrow = ({
  roleManifest: { recordsPermissions, applicationPermissions = [] },
  flatFieldMetadataMaps,
}: {
  roleManifest: Pick<
    RoleManifest,
    'recordsPermissions' | 'applicationPermissions'
  >;
  flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'];
}): void => {
  if (
    hasDuplicates(
      recordsPermissions.objects.map(
        ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
      ),
    ) ||
    hasDuplicates(
      applicationPermissions.map(
        ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
      ),
    )
  ) {
    throw new PermissionsException(
      'An object or an application is listed more than once',
      PermissionsExceptionCode.INVALID_ARG,
      {
        userFriendlyMessage: msg`An object or an application is listed more than once.`,
      },
    );
  }

  for (const objectRecordsPermissions of recordsPermissions.objects) {
    const canReadRecords =
      objectRecordsPermissions.canReadAllRecords ??
      recordsPermissions.canReadAllRecords ??
      false;
    const canWriteRecords = WRITE_RECORDS_PERMISSION_KEYS.some(
      (writeRecordsPermissionKey) =>
        objectRecordsPermissions[writeRecordsPermissionKey] ??
        recordsPermissions[writeRecordsPermissionKey] ??
        false,
    );

    if (!canReadRecords && canWriteRecords) {
      throw new PermissionsException(
        PermissionsExceptionMessage.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT,
        PermissionsExceptionCode.CANNOT_GIVE_WRITING_PERMISSION_ON_NON_READABLE_OBJECT,
        {
          userFriendlyMessage: msg`You cannot grant edit permissions without also granting read permissions. Please enable read access first.`,
        },
      );
    }

    for (const {
      unreadableFields = [],
      uneditableFields = [],
    } of objectRecordsPermissions.rowLevelRecordsPermissions ?? []) {
      for (const fieldUniversalIdentifier of [
        ...unreadableFields,
        ...uneditableFields,
      ]) {
        const flatFieldMetadata =
          flatFieldMetadataMaps.byUniversalIdentifier[fieldUniversalIdentifier];

        if (
          isDefined(flatFieldMetadata) &&
          !isFieldRestrictableOnRowLevelPermissionRule(flatFieldMetadata)
        ) {
          throw new PermissionsException(
            `Field ${flatFieldMetadata.name} cannot be restricted on a row level permission rule`,
            PermissionsExceptionCode.INVALID_ARG,
            {
              userFriendlyMessage: msg`Required fields and morph relations cannot be restricted on a row level permission rule.`,
            },
          );
        }
      }
    }
  }
};
