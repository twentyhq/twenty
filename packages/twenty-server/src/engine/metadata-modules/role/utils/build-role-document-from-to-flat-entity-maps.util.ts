import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromPermissionFlagToUniversalFlatRolePermissionFlag } from 'src/engine/core-modules/application/application-manifest/converters/from-permission-flag-to-universal-flat-role-permission-flag.util';
import { fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-records-permissions.util';
import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';
import { type MetadataToFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/types/metadata-to-flat-entity-maps-key.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-universal-flat-entity-by-universal-identifiers-maps-or-throw.util';
import { fromApplicationPermissionGrantToUniversalFlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/utils/from-application-permission-grant-to-universal-flat-role-application.util';
import { ROLE_DOCUMENT_METADATA_NAMES } from 'src/engine/metadata-modules/role/constants/role-document-metadata-names.constant';
import { removeDisabledOperationsFromRowLevelPermissionRule } from 'src/engine/metadata-modules/row-level-permission-predicate/utils/remove-disabled-operations-from-row-level-permission-rule.util';
import { type FromToAllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';

type RoleDocumentFlatEntityMapsKey = MetadataToFlatEntityMapsKey<
  (typeof ROLE_DOCUMENT_METADATA_NAMES)[number]
>;

type RoleDocumentUniversalFlatEntityMaps = Pick<
  AllUniversalFlatEntityMaps,
  RoleDocumentFlatEntityMapsKey
>;

type StoredIdentity = {
  universalIdentifier: string;
  applicationUniversalIdentifier: string;
  createdAt: string;
};

const toUniversalFlatEntityMaps = <
  TUniversalFlatEntity extends { universalIdentifier: string },
>(
  universalFlatEntities: TUniversalFlatEntity[],
) => ({
  byUniversalIdentifier: Object.fromEntries(
    universalFlatEntities.map((universalFlatEntity) => [
      universalFlatEntity.universalIdentifier,
      universalFlatEntity,
    ]),
  ),
});

const findRoleUniversalFlatEntityMaps = ({
  flatRole,
  flatEntityMaps,
}: {
  flatRole: UniversalFlatRole | undefined;
  flatEntityMaps: RoleDocumentUniversalFlatEntityMaps;
}): RoleDocumentUniversalFlatEntityMaps => {
  return {
    flatRoleMaps: toUniversalFlatEntityMaps(
      isDefined(flatRole) ? [flatRole] : [],
    ),
    flatObjectPermissionMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatObjectPermissionMaps,
        universalIdentifiers:
          flatRole?.objectPermissionUniversalIdentifiers ?? [],
      }),
    flatFieldPermissionMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatFieldPermissionMaps,
        universalIdentifiers:
          flatRole?.fieldPermissionUniversalIdentifiers ?? [],
      }),
    flatRowLevelPermissionRuleMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatRowLevelPermissionRuleMaps,
        universalIdentifiers:
          flatRole?.rowLevelPermissionRuleUniversalIdentifiers ?? [],
      }),
    flatRowLevelPermissionPredicateGroupMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps:
          flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
        universalIdentifiers:
          flatRole?.rowLevelPermissionPredicateGroupUniversalIdentifiers ?? [],
      }),
    flatRowLevelPermissionPredicateMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps:
          flatEntityMaps.flatRowLevelPermissionPredicateMaps,
        universalIdentifiers:
          flatRole?.rowLevelPermissionPredicateUniversalIdentifiers ?? [],
      }),
    flatRolePermissionFlagMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatRolePermissionFlagMaps,
        universalIdentifiers:
          flatRole?.rolePermissionFlagUniversalIdentifiers ?? [],
      }),
    flatRoleApplicationMaps:
      getSubUniversalFlatEntityByUniversalIdentifiersMapsOrThrow({
        universalFlatEntityMaps: flatEntityMaps.flatRoleApplicationMaps,
        universalIdentifiers:
          flatRole?.roleApplicationUniversalIdentifiers ?? [],
      }),
  };
};

const getStoredEntities = <TStoredEntity>(storedFlatEntityMaps: {
  byUniversalIdentifier: Partial<Record<string, TStoredEntity>>;
}): TStoredEntity[] =>
  Object.values(storedFlatEntityMaps.byUniversalIdentifier).filter(isDefined);

// Without this, every stored row would be deleted and recreated on each save
const withStoredIdentity = <TUniversalFlatEntity extends StoredIdentity>({
  universalFlatEntities,
  storedEntities,
  getNaturalKey,
}: {
  universalFlatEntities: TUniversalFlatEntity[];
  storedEntities: NoInfer<TUniversalFlatEntity>[];
  getNaturalKey: (universalFlatEntity: NoInfer<TUniversalFlatEntity>) => string;
}): TUniversalFlatEntity[] => {
  const storedEntityByNaturalKey = new Map(
    storedEntities.map((storedEntity) => [
      getNaturalKey(storedEntity),
      storedEntity,
    ]),
  );

  return universalFlatEntities.map((universalFlatEntity) => {
    const storedEntity = storedEntityByNaturalKey.get(
      getNaturalKey(universalFlatEntity),
    );

    return isDefined(storedEntity)
      ? {
          ...universalFlatEntity,
          universalIdentifier: storedEntity.universalIdentifier,
          applicationUniversalIdentifier:
            storedEntity.applicationUniversalIdentifier,
          createdAt: storedEntity.createdAt,
        }
      : universalFlatEntity;
  });
};

const byUniversalIdentifier = ({
  universalIdentifier,
}: {
  universalIdentifier: string;
}) => universalIdentifier;

// From is the stored role, to is the role the document describes: the builder diffs them
export const buildRoleDocumentFromToFlatEntityMaps = ({
  roleManifest,
  existingFlatRole,
  flatEntityMaps,
  workspaceCustomApplicationUniversalIdentifier,
  canWriteRowLevelPermissions,
  now,
}: {
  roleManifest: RoleManifest;
  existingFlatRole: UniversalFlatRole | undefined;
  flatEntityMaps: Pick<
    AllUniversalFlatEntityMaps,
    RoleDocumentFlatEntityMapsKey | 'flatObjectMetadataMaps'
  >;
  workspaceCustomApplicationUniversalIdentifier: string;
  // Without the entitlement the stored rules are kept as they are
  canWriteRowLevelPermissions: boolean;
  now: string;
}): FromToAllUniversalFlatEntityMaps => {
  const from = findRoleUniversalFlatEntityMaps({
    flatRole: existingFlatRole,
    flatEntityMaps,
  });

  const converterArgs = {
    roleManifest,
    applicationUniversalIdentifier:
      workspaceCustomApplicationUniversalIdentifier,
    now,
  };
  const roleUniversalIdentifier = roleManifest.universalIdentifier;
  const documentFlatRole = fromRoleManifestToUniversalFlatRole(converterArgs);
  const recordsPermissions =
    fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow(converterArgs);

  const storedFieldPermissions = getStoredEntities(
    from.flatFieldPermissionMaps,
  );
  const isRowLevelFieldPermission = ({
    rowLevelPermissionPredicateGroupUniversalIdentifier,
  }: {
    rowLevelPermissionPredicateGroupUniversalIdentifier: string | null;
  }) => isDefined(rowLevelPermissionPredicateGroupUniversalIdentifier);

  const documentFieldPermissions = withStoredIdentity({
    universalFlatEntities: recordsPermissions.fieldPermissions,
    storedEntities: storedFieldPermissions,
    getNaturalKey: ({
      fieldMetadataUniversalIdentifier,
      rowLevelPermissionPredicateGroupUniversalIdentifier,
    }) =>
      `${fieldMetadataUniversalIdentifier}:${rowLevelPermissionPredicateGroupUniversalIdentifier ?? ''}`,
  });

  const rowLevelPermissionMaps: Pick<
    RoleDocumentUniversalFlatEntityMaps,
    | 'flatRowLevelPermissionRuleMaps'
    | 'flatRowLevelPermissionPredicateGroupMaps'
    | 'flatRowLevelPermissionPredicateMaps'
  > = canWriteRowLevelPermissions
    ? {
        flatRowLevelPermissionRuleMaps: toUniversalFlatEntityMaps(
          withStoredIdentity({
            universalFlatEntities: recordsPermissions.rules.map((rule) => ({
              ...rule,
              ...removeDisabledOperationsFromRowLevelPermissionRule({
                ruleOperations: rule,
                flatObjectMetadata:
                  flatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
                    rule.objectMetadataUniversalIdentifier
                  ],
              }),
            })),
            storedEntities: getStoredEntities(
              from.flatRowLevelPermissionRuleMaps,
            ),
            getNaturalKey: byUniversalIdentifier,
          }),
        ),
        flatRowLevelPermissionPredicateGroupMaps: toUniversalFlatEntityMaps(
          withStoredIdentity({
            universalFlatEntities: recordsPermissions.predicateGroups,
            storedEntities: getStoredEntities(
              from.flatRowLevelPermissionPredicateGroupMaps,
            ),
            getNaturalKey: byUniversalIdentifier,
          }),
        ),
        flatRowLevelPermissionPredicateMaps: toUniversalFlatEntityMaps(
          withStoredIdentity({
            universalFlatEntities: recordsPermissions.predicates,
            storedEntities: getStoredEntities(
              from.flatRowLevelPermissionPredicateMaps,
            ),
            getNaturalKey: byUniversalIdentifier,
          }),
        ),
      }
    : {
        flatRowLevelPermissionRuleMaps: from.flatRowLevelPermissionRuleMaps,
        flatRowLevelPermissionPredicateGroupMaps:
          from.flatRowLevelPermissionPredicateGroupMaps,
        flatRowLevelPermissionPredicateMaps:
          from.flatRowLevelPermissionPredicateMaps,
      };

  const to: RoleDocumentUniversalFlatEntityMaps = {
    flatRoleMaps: toUniversalFlatEntityMaps([
      isDefined(existingFlatRole)
        ? {
            ...documentFlatRole,
            applicationUniversalIdentifier:
              existingFlatRole.applicationUniversalIdentifier,
            isEditable: existingFlatRole.isEditable,
            isSystemSideEffect: existingFlatRole.isSystemSideEffect,
            canBeAssignedToApplications:
              existingFlatRole.canBeAssignedToApplications,
            createdAt: existingFlatRole.createdAt,
          }
        : documentFlatRole,
    ]),
    flatObjectPermissionMaps: toUniversalFlatEntityMaps(
      withStoredIdentity({
        universalFlatEntities: recordsPermissions.objectPermissions,
        storedEntities: getStoredEntities(from.flatObjectPermissionMaps),
        getNaturalKey: ({ objectMetadataUniversalIdentifier }) =>
          objectMetadataUniversalIdentifier,
      }),
    ),
    flatFieldPermissionMaps: toUniversalFlatEntityMaps(
      canWriteRowLevelPermissions
        ? documentFieldPermissions
        : [
            ...documentFieldPermissions.filter(
              (fieldPermission) => !isRowLevelFieldPermission(fieldPermission),
            ),
            ...storedFieldPermissions.filter(isRowLevelFieldPermission),
          ],
    ),
    ...rowLevelPermissionMaps,
    flatRolePermissionFlagMaps: toUniversalFlatEntityMaps(
      withStoredIdentity({
        universalFlatEntities: (
          roleManifest.permissionFlagUniversalIdentifiers ?? []
        ).map((permissionFlagUniversalIdentifier) =>
          fromPermissionFlagToUniversalFlatRolePermissionFlag({
            permissionFlagUniversalIdentifier,
            roleUniversalIdentifier,
            applicationUniversalIdentifier:
              workspaceCustomApplicationUniversalIdentifier,
            now,
          }),
        ),
        storedEntities: getStoredEntities(from.flatRolePermissionFlagMaps),
        getNaturalKey: ({ permissionFlagUniversalIdentifier }) =>
          permissionFlagUniversalIdentifier,
      }),
    ),
    flatRoleApplicationMaps: toUniversalFlatEntityMaps(
      withStoredIdentity({
        universalFlatEntities: (roleManifest.applicationPermissions ?? []).map(
          (applicationPermissionGrant) =>
            fromApplicationPermissionGrantToUniversalFlatRoleApplication({
              applicationPermissionGrant,
              roleUniversalIdentifier,
              applicationUniversalIdentifier:
                workspaceCustomApplicationUniversalIdentifier,
              now,
            }),
        ),
        storedEntities: getStoredEntities(from.flatRoleApplicationMaps),
        getNaturalKey: ({ authorizedApplicationUniversalIdentifier }) =>
          authorizedApplicationUniversalIdentifier,
      }),
    ),
  };

  return Object.fromEntries(
    ROLE_DOCUMENT_METADATA_NAMES.map(getMetadataFlatEntityMapsKey).map(
      (flatEntityMapsKey) => [
        flatEntityMapsKey,
        { from: from[flatEntityMapsKey], to: to[flatEntityMapsKey] },
      ],
    ),
  );
};
