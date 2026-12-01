import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';
import { type UniversalFlatRowLevelPermissionRule } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-rule.type';

type ObjectRecordsGrants = Pick<
  UniversalFlatObjectPermission,
  | 'canReadObjectRecords'
  | 'canCreateObjectRecords'
  | 'canUpdateObjectRecords'
  | 'canSoftDeleteObjectRecords'
  | 'canDestroyObjectRecords'
>;

export const addRuleGrantsToObjectPermissions = <
  TObjectPermission extends ObjectRecordsGrants & {
    objectMetadataUniversalIdentifier: string;
  },
>({
  objectPermissions,
  rowLevelPermissionRules,
  buildObjectPermission,
}: {
  objectPermissions: TObjectPermission[];
  rowLevelPermissionRules: Pick<
    UniversalFlatRowLevelPermissionRule,
    | 'objectMetadataUniversalIdentifier'
    | 'canReadRecords'
    | 'canCreateRecords'
    | 'canUpdateRecords'
    | 'canSoftDeleteRecords'
    | 'canDestroyRecords'
  >[];
  buildObjectPermission: (args: {
    objectMetadataUniversalIdentifier: string;
    grants: ObjectRecordsGrants;
  }) => TObjectPermission;
}): TObjectPermission[] => {
  const ruleGrantsByObjectUniversalIdentifier = new Map<
    string,
    Record<keyof ObjectRecordsGrants, boolean>
  >();

  for (const rule of rowLevelPermissionRules) {
    const grants = ruleGrantsByObjectUniversalIdentifier.get(
      rule.objectMetadataUniversalIdentifier,
    );

    ruleGrantsByObjectUniversalIdentifier.set(
      rule.objectMetadataUniversalIdentifier,
      {
        canReadObjectRecords:
          (grants?.canReadObjectRecords ?? false) || rule.canReadRecords,
        canCreateObjectRecords:
          (grants?.canCreateObjectRecords ?? false) || rule.canCreateRecords,
        canUpdateObjectRecords:
          (grants?.canUpdateObjectRecords ?? false) || rule.canUpdateRecords,
        canSoftDeleteObjectRecords:
          (grants?.canSoftDeleteObjectRecords ?? false) ||
          rule.canSoftDeleteRecords,
        canDestroyObjectRecords:
          (grants?.canDestroyObjectRecords ?? false) || rule.canDestroyRecords,
      },
    );
  }

  // Null keeps the default of the role and of system objects
  const addRuleGrants = ({
    objectRecordsGrants,
    ruleGrants,
  }: {
    objectRecordsGrants: ObjectRecordsGrants | undefined;
    ruleGrants: Record<keyof ObjectRecordsGrants, boolean>;
  }): ObjectRecordsGrants => ({
    canReadObjectRecords:
      ruleGrants.canReadObjectRecords ||
      (objectRecordsGrants?.canReadObjectRecords ?? null),
    canCreateObjectRecords:
      ruleGrants.canCreateObjectRecords ||
      (objectRecordsGrants?.canCreateObjectRecords ?? null),
    canUpdateObjectRecords:
      ruleGrants.canUpdateObjectRecords ||
      (objectRecordsGrants?.canUpdateObjectRecords ?? null),
    canSoftDeleteObjectRecords:
      ruleGrants.canSoftDeleteObjectRecords ||
      (objectRecordsGrants?.canSoftDeleteObjectRecords ?? null),
    canDestroyObjectRecords:
      ruleGrants.canDestroyObjectRecords ||
      (objectRecordsGrants?.canDestroyObjectRecords ?? null),
  });

  const objectUniversalIdentifiersWithPermission = new Set(
    objectPermissions.map(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier,
    ),
  );

  return [
    ...objectPermissions.map((objectPermission) => {
      const ruleGrants = ruleGrantsByObjectUniversalIdentifier.get(
        objectPermission.objectMetadataUniversalIdentifier,
      );

      return isDefined(ruleGrants)
        ? {
            ...objectPermission,
            ...addRuleGrants({
              objectRecordsGrants: objectPermission,
              ruleGrants,
            }),
          }
        : objectPermission;
    }),
    ...[...ruleGrantsByObjectUniversalIdentifier]
      .filter(
        ([objectMetadataUniversalIdentifier, ruleGrants]) =>
          !objectUniversalIdentifiersWithPermission.has(
            objectMetadataUniversalIdentifier,
          ) && Object.values(ruleGrants).some(Boolean),
      )
      .map(([objectMetadataUniversalIdentifier, ruleGrants]) =>
        buildObjectPermission({
          objectMetadataUniversalIdentifier,
          grants: addRuleGrants({
            objectRecordsGrants: undefined,
            ruleGrants,
          }),
        }),
      ),
  ];
};
