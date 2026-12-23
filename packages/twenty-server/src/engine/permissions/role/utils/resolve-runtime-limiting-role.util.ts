import {
  type AiRunScope,
  hasAiRunScopeRepeatedEntries,
} from 'twenty-shared/ai';
import {
  buildRecordsPermissions,
  isTwentyPermissionFlagGrantedByRoleAccess,
  type RecordsPermissionsGrant,
  resolveCreateGrant,
  resolveEffectiveGrants,
} from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildResolveMorphRelationPermissionFieldIds } from 'src/engine/metadata-modules/role/utils/build-resolve-morph-relation-permission-field-ids.util';
import { computeRoleRecordsPermissions } from 'src/engine/permissions/role/utils/compute-role-records-permissions.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';
import { type RuntimeLimitingRole } from 'src/engine/permissions/principal/types/runtime-limiting-role.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

// a flag decides objects such as workflows regardless of their object permission, so a scope's explicit deny is applied after
const narrowRecordsPermissionsToExplicitDenies = ({
  recordsPermissions,
  declaredObjectRecordsPermissions,
}: {
  recordsPermissions: RoleRecordsPermissions;
  declaredObjectRecordsPermissions: (RecordsPermissionsGrant & {
    objectMetadataId: string;
  })[];
}): RoleRecordsPermissions => {
  const objects = { ...recordsPermissions.objects };

  for (const declaredRecordsPermissions of declaredObjectRecordsPermissions) {
    const grantedObjectRecordsPermissions =
      objects[declaredRecordsPermissions.objectMetadataId];

    if (!isDefined(grantedObjectRecordsPermissions)) {
      continue;
    }

    objects[declaredRecordsPermissions.objectMetadataId] = {
      ...grantedObjectRecordsPermissions,
      ...buildRecordsPermissions(
        (action) =>
          grantedObjectRecordsPermissions[action] &&
          (declaredRecordsPermissions[action] ?? true),
      ),
    };
  }

  return { ...recordsPermissions, objects };
};

export const resolveRuntimeLimitingRole = ({
  scope,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  scope: AiRunScope;
  flatObjectMetadataMaps: Pick<
    FlatEntityMaps<FlatObjectMetadata>,
    'byUniversalIdentifier'
  >;
  flatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
}): RuntimeLimitingRole => {
  if (hasAiRunScopeRepeatedEntries(scope)) {
    throw new PermissionsException(
      'An AI run scope lists an object or application more than once',
      PermissionsExceptionCode.INVALID_ARG,
    );
  }

  // a dropped entry could be a deny, so one naming metadata the workspace lacks fails the run
  const findObjectMetadataIdOrThrow = (objectUniversalIdentifier: string) => {
    const objectMetadataId =
      flatObjectMetadataMaps.byUniversalIdentifier[objectUniversalIdentifier]
        ?.id;

    if (!isDefined(objectMetadataId)) {
      throw new PermissionsException(
        `Object ${objectUniversalIdentifier} in an AI run scope does not exist`,
        PermissionsExceptionCode.INVALID_ARG,
      );
    }

    return objectMetadataId;
  };

  const { roleAccess, recordsPermissions } = resolveEffectiveGrants({
    grants: scope,
    source: 'runScope',
  });

  // an action the scope leaves out keeps the runtime default, such as readable system objects
  const declaredObjectRecordsPermissions = (
    scope.recordsPermissions?.objects ?? []
  ).map((object) => ({
    objectMetadataId: findObjectMetadataIdOrThrow(
      object.objectUniversalIdentifier,
    ),
    canReadAllRecords: object.canReadAllRecords,
    canCreateAllRecords: resolveCreateGrant(object),
    canUpdateAllRecords: object.canUpdateAllRecords,
    canSoftDeleteAllRecords: object.canSoftDeleteAllRecords,
    canDestroyAllRecords: object.canDestroyAllRecords,
  }));

  const findFieldMetadataIdOrThrow = ({
    objectUniversalIdentifier,
    objectMetadataId,
    fieldUniversalIdentifier,
  }: {
    objectUniversalIdentifier: string;
    objectMetadataId: string;
    fieldUniversalIdentifier: string;
  }) => {
    const flatFieldMetadata =
      flatFieldMetadataMaps.byUniversalIdentifier[fieldUniversalIdentifier];

    if (!isDefined(flatFieldMetadata)) {
      throw new PermissionsException(
        `Field ${fieldUniversalIdentifier} in an AI run scope does not exist`,
        PermissionsExceptionCode.INVALID_ARG,
      );
    }

    // attached to the named object, the restriction would miss the field's own
    if (flatFieldMetadata.objectMetadataId !== objectMetadataId) {
      throw new PermissionsException(
        `Field ${fieldUniversalIdentifier} does not belong to object ${objectUniversalIdentifier} in an AI run scope`,
        PermissionsExceptionCode.INVALID_ARG,
      );
    }

    return flatFieldMetadata.id;
  };

  const flatFieldMetadatas = Object.values(
    flatFieldMetadataMaps.byUniversalIdentifier,
  ).filter(isDefined);

  const flagGrantedRecordsPermissions = computeRoleRecordsPermissions({
    roleDefinition: {
      canCreateAllObjectRecords: recordsPermissions.canCreateAllRecords,
      canReadAllObjectRecords: recordsPermissions.canReadAllRecords,
      canUpdateAllObjectRecords: recordsPermissions.canUpdateAllRecords,
      canSoftDeleteAllObjectRecords: recordsPermissions.canSoftDeleteAllRecords,
      canDestroyAllObjectRecords: recordsPermissions.canDestroyAllRecords,
      isPermissionFlagGranted: (permissionFlag) =>
        isTwentyPermissionFlagGrantedByRoleAccess({
          roleAccess,
          permissionFlag,
        }),
      isPrincipalBaseAccessRole: false,
      areSystemObjectsReadableByDefault: true,
      objectPermissions: declaredObjectRecordsPermissions.map(
        (declaredRecordsPermissions) => ({
          objectMetadataId: declaredRecordsPermissions.objectMetadataId,
          canCreateObjectRecords:
            declaredRecordsPermissions.canCreateAllRecords,
          canReadObjectRecords: declaredRecordsPermissions.canReadAllRecords,
          canUpdateObjectRecords:
            declaredRecordsPermissions.canUpdateAllRecords,
          canSoftDeleteObjectRecords:
            declaredRecordsPermissions.canSoftDeleteAllRecords,
          canDestroyObjectRecords:
            declaredRecordsPermissions.canDestroyAllRecords,
        }),
      ),
      fieldPermissions: (scope.recordsPermissions?.objects ?? []).flatMap(
        ({
          objectUniversalIdentifier,
          unreadableFields = [],
          uneditableFields = [],
        }) => {
          const objectMetadataId = findObjectMetadataIdOrThrow(
            objectUniversalIdentifier,
          );

          return [...new Set([...unreadableFields, ...uneditableFields])].map(
            (fieldUniversalIdentifier) => ({
              objectMetadataId,
              fieldMetadataId: findFieldMetadataIdOrThrow({
                objectUniversalIdentifier,
                objectMetadataId,
                fieldUniversalIdentifier,
              }),
              rowLevelPermissionRuleId: null,
              sourceFieldMetadataId: null,
              canReadFieldValue: unreadableFields.includes(
                fieldUniversalIdentifier,
              )
                ? false
                : null,
              canUpdateFieldValue: uneditableFields.includes(
                fieldUniversalIdentifier,
              )
                ? false
                : null,
            }),
          );
        },
      ),
      rowLevelPermissionRules: [],
      rowLevelPermissionPredicates: [],
      rowLevelPermissionPredicateGroups: [],
    },
    objectMetadataCollection: Object.values(
      flatObjectMetadataMaps.byUniversalIdentifier,
    ).filter(isDefined),
    resolveMorphRelationPermissionFieldIds:
      buildResolveMorphRelationPermissionFieldIds(
        flatFieldMetadatas.filter(
          (flatFieldMetadata) =>
            flatFieldMetadata.type === FieldMetadataType.MORPH_RELATION,
        ),
      ),
  });

  return {
    recordsPermissions: narrowRecordsPermissionsToExplicitDenies({
      recordsPermissions: flagGrantedRecordsPermissions,
      declaredObjectRecordsPermissions,
    }),
    roleAccess,
  };
};
