import {
  nestRowLevelPermissionRuleManifests,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { RowLevelPermissionPredicateGroupLogicalOperator } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type SaveRoleRuleInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleInputProblems } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-problems.util';
import { type RoleInputNameResolver } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-name-resolver.util';

export const buildRuleManifestFromRuleInput = ({
  path,
  rule,
  storedRuleIds,
  flatObjectMetadata,
  flatWorkspaceMemberObjectMetadata,
  flatObjectMetadataMaps,
  nameResolver,
  problems,
}: {
  path: string;
  rule: SaveRoleRuleInput;
  storedRuleIds: string[];
  flatObjectMetadata: FlatObjectMetadata;
  flatWorkspaceMemberObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: AllFlatEntityMaps['flatObjectMetadataMaps'];
  nameResolver: Pick<RoleInputNameResolver, 'findField'>;
  problems: Pick<RoleInputProblems, 'report'>;
}): RowLevelRecordsPermissionsManifest => {
  const {
    id,
    predicates,
    predicateGroups = [],
    fields = [],
    ...operations
  } = rule;
  const universalIdentifier = id ?? v4();
  const objectUniversalIdentifier = flatObjectMetadata.universalIdentifier;

  if (isDefined(id) && !storedRuleIds.includes(id)) {
    problems.report({
      path: `${path}.id`,
      problem: `this role has no rule ${id} on ${flatObjectMetadata.nameSingular}. ${
        isNonEmptyArray(storedRuleIds)
          ? `Its rules: ${storedRuleIds.join(', ')}.`
          : 'It has none.'
      } Leave id out to add a rule.`,
    });
  }

  if (!Object.values(operations).some((isGranted) => isGranted === true)) {
    problems.report({
      path,
      problem: 'the rule gives no access. Set at least canReadRecords to true.',
    });
  }

  const identifierByGroupId = new Map<string, string>();
  const findGroupIdentifier = ({
    path: groupReferencePath,
    groupId,
  }: {
    path: string;
    groupId: string | null | undefined;
  }): string | null => {
    if (!isDefined(groupId)) {
      return null;
    }

    const groupIdentifier = identifierByGroupId.get(groupId);

    if (!isDefined(groupIdentifier)) {
      problems.report({
        path: groupReferencePath,
        problem: `no group "${groupId}" is listed before it in predicateGroups of this rule.`,
      });
    }

    return groupIdentifier ?? null;
  };

  const groupManifests = predicateGroups.map((group, index) => {
    const groupPath = `${path}.predicateGroups[${index}]`;
    const parentPredicateGroupUniversalIdentifier = findGroupIdentifier({
      path: `${groupPath}.parentPredicateGroupId`,
      groupId: group.parentPredicateGroupId,
    });
    const groupUniversalIdentifier = v4();

    if (identifierByGroupId.has(group.id)) {
      problems.report({
        path: `${groupPath}.id`,
        problem: `"${group.id}" is used by more than one group.`,
      });
    }
    identifierByGroupId.set(group.id, groupUniversalIdentifier);

    return {
      universalIdentifier: groupUniversalIdentifier,
      objectUniversalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier: universalIdentifier,
      logicalOperator: group.logicalOperator,
      parentPredicateGroupUniversalIdentifier,
      position: index,
    };
  });

  const findRelatedObject = (
    relationField: FlatFieldMetadata | undefined,
  ): FlatObjectMetadata | undefined =>
    isDefined(relationField?.relationTargetObjectMetadataUniversalIdentifier)
      ? flatObjectMetadataMaps.byUniversalIdentifier[
          relationField.relationTargetObjectMetadataUniversalIdentifier
        ]
      : undefined;

  const predicateManifests = predicates.flatMap((predicate, index) => {
    const predicatePath = `${path}.predicates[${index}]`;
    const findFieldIdentifier = ({
      property,
      object,
    }: {
      property:
        | 'fieldName'
        | 'workspaceMemberFieldName'
        | 'workspaceMemberRelationFilterFieldName';
      object: FlatObjectMetadata | undefined;
    }): string | null => {
      const fieldName = predicate[property];

      return isDefined(fieldName) && isDefined(object)
        ? (nameResolver.findField({
            path: `${predicatePath}.${property}`,
            fieldName,
            flatObjectMetadata: object,
          })?.universalIdentifier ?? null)
        : null;
    };
    const findRelation = ({
      property,
      object,
    }: {
      property: 'relationFieldName' | 'workspaceMemberRelationFieldName';
      object: FlatObjectMetadata;
    }) => {
      const relationFieldName = predicate[property];

      if (!isDefined(relationFieldName)) {
        return { relatedObject: object };
      }

      const relationField = nameResolver.findField({
        path: `${predicatePath}.${property}`,
        fieldName: relationFieldName,
        flatObjectMetadata: object,
      });
      const relatedObject = findRelatedObject(relationField);

      if (isDefined(relationField) && !isDefined(relatedObject)) {
        problems.report({
          path: `${predicatePath}.${property}`,
          problem: `"${relationFieldName}" is not a relation to one object.`,
        });
      }

      return { relationField, relatedObject };
    };

    const { relationField, relatedObject } = findRelation({
      property: 'relationFieldName',
      object: flatObjectMetadata,
    });
    const {
      relationField: workspaceMemberRelationField,
      relatedObject: workspaceMemberRelatedObject,
    } = findRelation({
      property: 'workspaceMemberRelationFieldName',
      object: flatWorkspaceMemberObjectMetadata,
    });
    const fieldUniversalIdentifier = findFieldIdentifier({
      property: 'fieldName',
      object: relatedObject,
    });
    const manifest = {
      universalIdentifier: v4(),
      objectUniversalIdentifier,
      rowLevelPermissionRuleUniversalIdentifier: universalIdentifier,
      predicateGroupUniversalIdentifier: findGroupIdentifier({
        path: `${predicatePath}.predicateGroupId`,
        groupId: predicate.predicateGroupId,
      }),
      relationFieldUniversalIdentifier:
        relationField?.universalIdentifier ?? null,
      operand: predicate.operand,
      value: predicate.value ?? null,
      subFieldName: predicate.subFieldName ?? null,
      workspaceMemberFieldUniversalIdentifier: findFieldIdentifier({
        property: 'workspaceMemberFieldName',
        object: workspaceMemberRelatedObject,
      }),
      workspaceMemberSubFieldName:
        predicate.workspaceMemberSubFieldName ?? null,
      workspaceMemberRelationFieldUniversalIdentifier:
        workspaceMemberRelationField?.universalIdentifier ?? null,
      workspaceMemberRelationFilterFieldUniversalIdentifier:
        findFieldIdentifier({
          property: 'workspaceMemberRelationFilterFieldName',
          object: workspaceMemberRelatedObject,
        }),
      workspaceMemberRelationFilterValues:
        predicate.workspaceMemberRelationFilterValues ?? null,
      position: index,
    };

    return isDefined(fieldUniversalIdentifier)
      ? [{ ...manifest, fieldUniversalIdentifier }]
      : [];
  });

  const unreadableFields: string[] = [];
  const uneditableFields: string[] = [];

  fields.forEach(({ fieldName, access }, index) => {
    const flatFieldMetadata = nameResolver.findField({
      path: `${path}.fields[${index}].fieldName`,
      fieldName,
      flatObjectMetadata,
    });

    if (!isDefined(flatFieldMetadata) || access === 'FULL') {
      return;
    }

    if (access === 'HIDDEN') {
      unreadableFields.push(flatFieldMetadata.universalIdentifier);
    }
    uneditableFields.push(flatFieldMetadata.universalIdentifier);
  });

  const {
    rules: [ruleManifest],
  } = nestRowLevelPermissionRuleManifests({
    rules: [{ ...operations, universalIdentifier, objectUniversalIdentifier }],
    predicateGroups: groupManifests,
    predicates: predicateManifests,
  });
  const {
    objectUniversalIdentifier: _objectUniversalIdentifier,
    predicates: rootPredicates = [],
    predicateGroups: rootPredicateGroups = [],
    ...ruleOperations
  } = ruleManifest;

  const rootConditions = {
    predicates: rootPredicates,
    predicateGroups: rootPredicateGroups,
  };
  const ruleAccess = { ...ruleOperations, unreadableFields, uneditableFields };

  // A rule's field restrictions are stored on its first group, so the group has to hold every condition
  const needsWrappingGroup =
    isNonEmptyArray(uneditableFields) &&
    (isNonEmptyArray(rootPredicates) || rootPredicateGroups.length !== 1);

  if (!needsWrappingGroup) {
    return { ...ruleAccess, ...rootConditions };
  }

  return {
    ...ruleAccess,
    predicateGroups: [
      {
        universalIdentifier: v4(),
        logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.AND,
        position: 0,
        ...rootConditions,
      },
    ],
  };
};
