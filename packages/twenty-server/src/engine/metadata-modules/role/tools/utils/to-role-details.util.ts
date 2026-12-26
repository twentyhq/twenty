import {
  type FieldRestrictionsManifest,
  flattenRowLevelPermissionRuleManifests,
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type SaveRoleInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleToolFlatEntityMaps } from 'src/engine/metadata-modules/role/tools/types/role-tool-flat-entity-maps.type';
import { toRoleWideAccess } from 'src/engine/metadata-modules/role/tools/utils/to-role-wide-access.util';

const withoutEmptyValues = <TValue extends Record<string, unknown>>(
  value: TValue,
): TValue =>
  Object.fromEntries(
    Object.entries(value).filter(
      ([, property]) =>
        isDefined(property) &&
        (!Array.isArray(property) || property.length > 0),
    ),
  ) as TValue;

// The save_role input that describes the role as it is, so what is read can be edited and sent back
export const toRoleDetails = ({
  id,
  isEditable,
  roleManifest,
  flatEntityMaps: {
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatPermissionFlagMaps,
    flatApplicationMaps,
  },
}: {
  id: string;
  isEditable: boolean;
  roleManifest: RoleManifest;
  flatEntityMaps: RoleToolFlatEntityMaps;
}): SaveRoleInput & { isEditable: boolean } => {
  const findFieldName = (
    fieldUniversalIdentifier: string | null | undefined,
  ): string | undefined =>
    isDefined(fieldUniversalIdentifier)
      ? flatFieldMetadataMaps.byUniversalIdentifier[fieldUniversalIdentifier]
          ?.name
      : undefined;

  const toFields = ({
    unreadableFields = [],
    uneditableFields = [],
  }: FieldRestrictionsManifest) =>
    [...new Set([...unreadableFields, ...uneditableFields])].flatMap(
      (fieldUniversalIdentifier) => {
        const fieldName = findFieldName(fieldUniversalIdentifier);

        return isDefined(fieldName)
          ? [
              {
                fieldName,
                access: unreadableFields.includes(fieldUniversalIdentifier)
                  ? ('HIDDEN' as const)
                  : ('READ_ONLY' as const),
              },
            ]
          : [];
      },
    );

  const toRule = (
    rule: RowLevelRecordsPermissionsManifest,
    objectUniversalIdentifier: string,
  ) => {
    const { predicates, predicateGroups } =
      flattenRowLevelPermissionRuleManifests({
        rules: [{ ...rule, objectUniversalIdentifier }],
      });

    return withoutEmptyValues({
      id: rule.universalIdentifier,
      canReadRecords: rule.canReadRecords,
      canCreateRecords: rule.canCreateRecords,
      canUpdateRecords: rule.canUpdateRecords,
      canSoftDeleteRecords: rule.canSoftDeleteRecords,
      canDestroyRecords: rule.canDestroyRecords,
      predicates: predicates.map((predicate) =>
        withoutEmptyValues({
          fieldName: findFieldName(predicate.fieldUniversalIdentifier) ?? '',
          relationFieldName: findFieldName(
            predicate.relationFieldUniversalIdentifier,
          ),
          operand: predicate.operand,
          value: predicate.value as NonNullable<
            NonNullable<SaveRoleInput['objects']>[number]['rules']
          >[number]['predicates'][number]['value'],
          subFieldName: predicate.subFieldName,
          workspaceMemberFieldName: findFieldName(
            predicate.workspaceMemberFieldUniversalIdentifier,
          ),
          workspaceMemberSubFieldName: predicate.workspaceMemberSubFieldName,
          workspaceMemberRelationFieldName: findFieldName(
            predicate.workspaceMemberRelationFieldUniversalIdentifier,
          ),
          workspaceMemberRelationFilterFieldName: findFieldName(
            predicate.workspaceMemberRelationFilterFieldUniversalIdentifier,
          ),
          workspaceMemberRelationFilterValues:
            predicate.workspaceMemberRelationFilterValues,
          predicateGroupId: predicate.predicateGroupUniversalIdentifier,
        }),
      ),
      predicateGroups: predicateGroups.map((predicateGroup) =>
        withoutEmptyValues({
          id: predicateGroup.universalIdentifier,
          logicalOperator: predicateGroup.logicalOperator,
          parentPredicateGroupId:
            predicateGroup.parentPredicateGroupUniversalIdentifier,
        }),
      ),
      fields: toFields(rule),
    });
  };

  const toObject = (object: ObjectRecordsPermissionsManifest) => {
    const objectName =
      flatObjectMetadataMaps.byUniversalIdentifier[
        object.objectUniversalIdentifier
      ]?.nameSingular;

    return isDefined(objectName)
      ? [
          withoutEmptyValues({
            objectName,
            canReadAllRecords: object.canReadAllRecords,
            canCreateAllRecords: object.canCreateAllRecords,
            canUpdateAllRecords: object.canUpdateAllRecords,
            canSoftDeleteAllRecords: object.canSoftDeleteAllRecords,
            canDestroyAllRecords: object.canDestroyAllRecords,
            fields: toFields(object),
            rules: object.rowLevelRecordsPermissions?.map((rule) =>
              toRule(rule, object.objectUniversalIdentifier),
            ),
          }),
        ]
      : [];
  };

  return withoutEmptyValues({
    id,
    isEditable,
    ...toRoleWideAccess(roleManifest),
    objects: roleManifest.recordsPermissions.objects.flatMap(toObject),
    permissionFlags: (
      roleManifest.permissionFlagUniversalIdentifiers ?? []
    ).flatMap((permissionFlagUniversalIdentifier) => {
      const key =
        flatPermissionFlagMaps.byUniversalIdentifier[
          permissionFlagUniversalIdentifier
        ]?.key;

      return isDefined(key) ? [{ key, isGranted: true }] : [];
    }),
    applications: (roleManifest.applicationPermissions ?? []).flatMap(
      ({
        applicationUniversalIdentifier,
        canAccessApplication,
        canAccessAllPermissionFlags,
      }) => {
        const applicationId =
          flatApplicationMaps.idByUniversalIdentifier[
            applicationUniversalIdentifier
          ];
        const applicationName = isDefined(applicationId)
          ? flatApplicationMaps.byId[applicationId]?.name
          : undefined;

        return isDefined(applicationName)
          ? [
              {
                applicationName,
                canAccessApplication,
                canAccessAllPermissionFlags,
              },
            ]
          : [];
      },
    ),
  });
};
