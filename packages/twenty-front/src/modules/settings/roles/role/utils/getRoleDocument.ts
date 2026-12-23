import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import {
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
  type RowLevelPermissionRulePredicateGroupManifest,
  type RowLevelPermissionRulePredicateManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  type FieldPermission,
  type RowLevelPermissionPredicate,
  type RowLevelPermissionPredicateGroup,
} from '~/generated-metadata/graphql';

type IdentifiedMetadata = { id: string; universalIdentifier: string };

export type RoleDocumentMetadata = {
  objectMetadataItems: IdentifiedMetadata[];
  fieldMetadataItems: IdentifiedMetadata[];
  permissionFlags: { key: string; universalIdentifier: string }[];
  applications: IdentifiedMetadata[];
};

const findUniversalIdentifierOrThrow = (
  universalIdentifierById: Map<string, string>,
  id: string,
) => {
  const universalIdentifier = universalIdentifierById.get(id);

  if (!isDefined(universalIdentifier)) {
    throw new Error(doNotTranslate(`No metadata found for ${id}`));
  }

  return universalIdentifier;
};

const byId = (identifiedMetadataItems: IdentifiedMetadata[]) =>
  new Map(
    identifiedMetadataItems.map(({ id, universalIdentifier }) => [
      id,
      universalIdentifier,
    ]),
  );

const getFieldRestrictions = ({
  fieldPermissions,
  toFieldUniversalIdentifier,
}: {
  fieldPermissions: FieldPermission[];
  toFieldUniversalIdentifier: (fieldMetadataId: string) => string;
}) => {
  const unreadableFields = fieldPermissions
    .filter(({ canReadFieldValue }) => canReadFieldValue === false)
    .map(({ fieldMetadataId }) => toFieldUniversalIdentifier(fieldMetadataId))
    .toSorted();
  const uneditableFields = fieldPermissions
    .filter(({ canUpdateFieldValue }) => canUpdateFieldValue === false)
    .map(({ fieldMetadataId }) => toFieldUniversalIdentifier(fieldMetadataId))
    .toSorted();

  return {
    ...(unreadableFields.length > 0 ? { unreadableFields } : {}),
    ...(uneditableFields.length > 0 ? { uneditableFields } : {}),
  };
};

// The role as the saveRole mutation takes it
export const getRoleDocument = ({
  role,
  metadata,
}: {
  role: RoleWithPartialMembers;
  metadata: RoleDocumentMetadata;
}): RoleManifest => {
  const objectUniversalIdentifierById = byId(metadata.objectMetadataItems);
  const fieldUniversalIdentifierById = byId(metadata.fieldMetadataItems);
  const applicationUniversalIdentifierById = byId(metadata.applications);
  const permissionFlagUniversalIdentifierByKey = new Map(
    metadata.permissionFlags.map(({ key, universalIdentifier }) => [
      key,
      universalIdentifier,
    ]),
  );
  const toObjectUniversalIdentifier = (objectMetadataId: string) =>
    findUniversalIdentifierOrThrow(
      objectUniversalIdentifierById,
      objectMetadataId,
    );
  const toFieldUniversalIdentifier = (fieldMetadataId: string) =>
    findUniversalIdentifierOrThrow(
      fieldUniversalIdentifierById,
      fieldMetadataId,
    );
  const toOptionalFieldUniversalIdentifier = (
    fieldMetadataId: string | null | undefined,
  ) =>
    isDefined(fieldMetadataId)
      ? toFieldUniversalIdentifier(fieldMetadataId)
      : null;
  const rules = role.rowLevelPermissionRules ?? [];
  const predicates = role.rowLevelPermissionPredicates ?? [];
  const predicateGroups = role.rowLevelPermissionPredicateGroups ?? [];

  const toPredicateManifest = (
    predicate: RowLevelPermissionPredicate,
  ): RowLevelPermissionRulePredicateManifest => ({
    universalIdentifier: predicate.universalIdentifier,
    fieldUniversalIdentifier: toFieldUniversalIdentifier(
      predicate.fieldMetadataId,
    ),
    relationFieldUniversalIdentifier: toOptionalFieldUniversalIdentifier(
      predicate.relationFieldMetadataId,
    ),
    operand: RowLevelPermissionPredicateOperand[predicate.operand],
    value: predicate.value ?? null,
    subFieldName: predicate.subFieldName ?? null,
    workspaceMemberFieldUniversalIdentifier: toOptionalFieldUniversalIdentifier(
      predicate.workspaceMemberFieldMetadataId,
    ),
    workspaceMemberSubFieldName: predicate.workspaceMemberSubFieldName ?? null,
    workspaceMemberRelationFieldUniversalIdentifier:
      toOptionalFieldUniversalIdentifier(
        predicate.workspaceMemberRelationFieldMetadataId,
      ),
    workspaceMemberRelationFilterFieldUniversalIdentifier:
      toOptionalFieldUniversalIdentifier(
        predicate.workspaceMemberRelationFilterFieldMetadataId,
      ),
    workspaceMemberRelationFilterValues:
      predicate.workspaceMemberRelationFilterValues ?? null,
    position: predicate.positionInRowLevelPermissionPredicateGroup ?? null,
  });

  const toPredicateGroupManifest = (
    predicateGroup: RowLevelPermissionPredicateGroup,
  ): RowLevelPermissionRulePredicateGroupManifest => ({
    universalIdentifier: predicateGroup.universalIdentifier,
    logicalOperator:
      RowLevelPermissionPredicateGroupLogicalOperator[
        predicateGroup.logicalOperator
      ],
    position: predicateGroup.positionInRowLevelPermissionPredicateGroup ?? null,
    predicates: predicates
      .filter(
        ({ rowLevelPermissionPredicateGroupId }) =>
          rowLevelPermissionPredicateGroupId === predicateGroup.id,
      )
      .map(toPredicateManifest),
    predicateGroups: predicateGroups
      .filter(
        ({ parentRowLevelPermissionPredicateGroupId }) =>
          parentRowLevelPermissionPredicateGroupId === predicateGroup.id,
      )
      .map(toPredicateGroupManifest),
  });

  const toRowLevelRecordsPermissionsManifest = (
    rule: (typeof rules)[number],
  ): RowLevelRecordsPermissionsManifest => {
    const rootPredicateGroups = predicateGroups.filter(
      (predicateGroup) =>
        predicateGroup.rowLevelPermissionRuleId === rule.id &&
        !isDefined(predicateGroup.parentRowLevelPermissionPredicateGroupId),
    );
    const ruleFieldPermissions = (
      role.rowLevelPermissionFieldPermissions ?? []
    ).filter(({ rowLevelPermissionPredicateGroupId }) =>
      rootPredicateGroups.some(
        ({ id }) => id === rowLevelPermissionPredicateGroupId,
      ),
    );
    const isFieldRestrictionsHolder = ({ id }: { id: string }) =>
      ruleFieldPermissions.some(
        ({ rowLevelPermissionPredicateGroupId }) =>
          rowLevelPermissionPredicateGroupId === id,
      );

    return {
      universalIdentifier: rule.universalIdentifier,
      canReadRecords: rule.canReadRecords,
      canCreateRecords: rule.canCreateRecords,
      canUpdateRecords: rule.canUpdateRecords,
      canSoftDeleteRecords: rule.canSoftDeleteRecords,
      canDestroyRecords: rule.canDestroyRecords,
      predicates: predicates
        .filter(
          (predicate) =>
            predicate.rowLevelPermissionRuleId === rule.id &&
            !isDefined(predicate.rowLevelPermissionPredicateGroupId),
        )
        .map(toPredicateManifest),
      // The rule's field restrictions are stored on its first predicate group
      predicateGroups: [
        ...rootPredicateGroups.filter(isFieldRestrictionsHolder),
        ...rootPredicateGroups.filter(
          (predicateGroup) => !isFieldRestrictionsHolder(predicateGroup),
        ),
      ].map(toPredicateGroupManifest),
      ...getFieldRestrictions({
        fieldPermissions: ruleFieldPermissions,
        toFieldUniversalIdentifier,
      }),
    };
  };

  const objectPermissions = role.objectPermissions ?? [];
  const fieldPermissions = role.fieldPermissions ?? [];
  // A rule without a predicate restricts nothing, so it is not part of the role
  const enforcedRules = rules.filter((rule) =>
    predicates.some(
      ({ rowLevelPermissionRuleId }) => rowLevelPermissionRuleId === rule.id,
    ),
  );

  const objectMetadataIds = [
    ...new Set([
      ...objectPermissions.map(({ objectMetadataId }) => objectMetadataId),
      ...fieldPermissions.map(({ objectMetadataId }) => objectMetadataId),
      ...enforcedRules.map(({ objectMetadataId }) => objectMetadataId),
    ]),
  ];

  const objects = objectMetadataIds
    .map((objectMetadataId): ObjectRecordsPermissionsManifest => {
      const objectPermission = objectPermissions.find(
        (objectPermissionToFind) =>
          objectPermissionToFind.objectMetadataId === objectMetadataId,
      );
      const objectRules = enforcedRules.filter(
        (rule) => rule.objectMetadataId === objectMetadataId,
      );

      return {
        objectUniversalIdentifier:
          toObjectUniversalIdentifier(objectMetadataId),
        ...(isDefined(objectPermission?.canReadObjectRecords)
          ? { canReadAllRecords: objectPermission.canReadObjectRecords }
          : {}),
        ...(isDefined(objectPermission?.canUpdateObjectRecords)
          ? { canUpdateAllRecords: objectPermission.canUpdateObjectRecords }
          : {}),
        ...(isDefined(objectPermission?.canSoftDeleteObjectRecords)
          ? {
              canSoftDeleteAllRecords:
                objectPermission.canSoftDeleteObjectRecords,
            }
          : {}),
        ...(isDefined(objectPermission?.canDestroyObjectRecords)
          ? { canDestroyAllRecords: objectPermission.canDestroyObjectRecords }
          : {}),
        ...getFieldRestrictions({
          fieldPermissions: fieldPermissions.filter(
            (fieldPermission) =>
              fieldPermission.objectMetadataId === objectMetadataId,
          ),
          toFieldUniversalIdentifier,
        }),
        ...(objectRules.length > 0
          ? {
              rowLevelRecordsPermissions: objectRules.map(
                toRowLevelRecordsPermissionsManifest,
              ),
            }
          : {}),
      };
    })
    .toSorted((objectA, objectB) =>
      objectA.objectUniversalIdentifier.localeCompare(
        objectB.objectUniversalIdentifier,
      ),
    );

  return {
    universalIdentifier: role.universalIdentifier ?? role.id,
    label: role.label,
    ...(isDefined(role.description) ? { description: role.description } : {}),
    ...(isDefined(role.icon) ? { icon: role.icon } : {}),
    canUpdateAllSettings: role.canUpdateAllSettings,
    canAccessAllTools: role.canAccessAllTools,
    canAccessAllApplications: role.canAccessAllApplications,
    canAccessAllInboxChannels: role.canAccessAllInboxChannels,
    canBeAssignedToUsers: role.canBeAssignedToUsers,
    canBeAssignedToAgents: role.canBeAssignedToAgents,
    canBeAssignedToApiKeys: role.canBeAssignedToApiKeys,
    permissionFlagUniversalIdentifiers: (role.permissionFlags ?? [])
      .map(({ flag }) =>
        findUniversalIdentifierOrThrow(
          permissionFlagUniversalIdentifierByKey,
          flag,
        ),
      )
      .toSorted(),
    // An entry for an app that is no longer installed has nothing left to grant
    applicationPermissions: role.roleApplications
      .flatMap(
        ({
          authorizedApplicationId,
          canAccessApplication,
          canAccessAllPermissionFlags,
        }) => {
          const applicationUniversalIdentifier =
            applicationUniversalIdentifierById.get(authorizedApplicationId);

          return isDefined(applicationUniversalIdentifier)
            ? [
                {
                  applicationUniversalIdentifier,
                  canAccessApplication,
                  canAccessAllPermissionFlags,
                },
              ]
            : [];
        },
      )
      .toSorted((applicationA, applicationB) =>
        applicationA.applicationUniversalIdentifier.localeCompare(
          applicationB.applicationUniversalIdentifier,
        ),
      ),
    recordsPermissions: {
      canReadAllRecords: role.canReadAllObjectRecords,
      canUpdateAllRecords: role.canUpdateAllObjectRecords,
      canSoftDeleteAllRecords: role.canSoftDeleteAllObjectRecords,
      canDestroyAllRecords: role.canDestroyAllObjectRecords,
      objects,
    },
  };
};
