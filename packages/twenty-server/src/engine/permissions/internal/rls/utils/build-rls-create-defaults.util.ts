/* @license Enterprise */

import { isBoolean, isNumber, isString } from '@sniptt/guards';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  FieldMetadataType,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import {
  isDefined,
  isFormulaFieldMetadata,
  isNonEmptyArray,
  isPlainObject,
} from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { isRowAccessDeniedToPrincipals } from 'src/engine/permissions/internal/combine/utils/is-row-access-denied-to-principals.util';
import { arePrivateRecordsApplicable } from 'src/engine/permissions/internal/private-record/utils/are-private-records-applicable.util';
import { findRelatedRecordPathUnreadableNestedFields } from 'src/engine/permissions/internal/related-record-path/utils/find-related-record-path-unreadable-nested-fields.util';
import { buildMemberFieldValuesOrThrow } from 'src/engine/permissions/internal/rls/utils/build-member-field-values-or-throw.util';
import { buildPredicateRecordFilter } from 'src/engine/permissions/internal/rls/utils/build-rls-record-filter.util';
import { findRlsFieldColumnName } from 'src/engine/permissions/internal/rls/utils/find-rls-field-column-name.util';
import { findRlsRulesAccessingOperation } from 'src/engine/permissions/internal/rls/utils/find-rls-rules-accessing-operation.util';
import { isRlsPredicateAtRootConjunction } from 'src/engine/permissions/internal/rls/utils/is-rls-predicate-at-root-conjunction.util';
import { resolveRlsWorkspaceMember } from 'src/engine/permissions/internal/rls/utils/resolve-rls-workspace-member.util';

const DEFAULTABLE_FIELD_TYPES = new Set([
  FieldMetadataType.TEXT,
  FieldMetadataType.SELECT,
  FieldMetadataType.NUMBER,
  FieldMetadataType.NUMERIC,
  FieldMetadataType.BOOLEAN,
  FieldMetadataType.DATE,
  FieldMetadataType.RELATION,
]);

const canCopyMemberField = (
  request: PermissionsObjectAccessRequest,
  fieldMetadataId: string,
) => {
  const { metadataMaps, computedRecordPermissions } = request;
  const field = findFlatEntityByIdInFlatEntityMaps({
    flatEntityMaps: metadataMaps.flatFieldMetadataMaps,
    flatEntityId: fieldMetadataId,
  });
  const memberObject =
    metadataMaps.flatObjectMetadataMaps.byUniversalIdentifier[
      STANDARD_OBJECTS.workspaceMember.universalIdentifier
    ];

  if (
    !isDefined(memberObject) ||
    field?.isActive !== true ||
    field.objectMetadataId !== memberObject.id
  ) {
    return false;
  }

  if (field.name === 'id') {
    return true;
  }

  const permissions = computedRecordPermissions.objects[memberObject.id];
  const readRequest = {
    ...request,
    flatObjectMetadata: memberObject,
    operationType: 'read' as const,
  };

  // RLS can evaluate values that the caller may not copy to another record.
  return (
    permissions?.canReadAllRecords === true &&
    !permissions.unreadableFields.includes(field.id) &&
    field.name !== 'avatarUrl' &&
    !isFormulaFieldMetadata(field) &&
    !isRowAccessDeniedToPrincipals(readRequest) &&
    !arePrivateRecordsApplicable(readRequest) &&
    !findRelatedRecordPathUnreadableNestedFields(readRequest).some(
      ({ fieldMetadataId }) => fieldMetadataId === field.id,
    )
  );
};

export const buildRlsCreateDefaults = (
  request: PermissionsObjectAccessRequest,
) => {
  const {
    flatObjectMetadata: { id: objectMetadataId },
    computedRecordPermissions,
    metadataMaps,
  } = request;
  const uneditableFields =
    computedRecordPermissions.objects[objectMetadataId]?.uneditableFields;

  if (!isNonEmptyArray(uneditableFields)) {
    return;
  }

  const rules = findRlsRulesAccessingOperation({
    computedRecordPermissions,
    objectMetadataId,
    operationType: 'create',
  });

  if (rules?.length !== 1) {
    return;
  }

  const { predicates, predicateGroups } = rules[0];
  const workspaceMember = resolveRlsWorkspaceMember(request);
  const candidates = predicates.filter(
    (predicate) =>
      predicate.objectMetadataId === objectMetadataId &&
      predicate.operand === RowLevelPermissionPredicateOperand.IS &&
      uneditableFields.includes(predicate.fieldMetadataId) &&
      !isDefined(predicate.subFieldName) &&
      !isDefined(predicate.relationFieldMetadataId) &&
      !isDefined(predicate.workspaceMemberRelationFieldMetadataId) &&
      !isDefined(predicate.workspaceMemberSubFieldName) &&
      isRlsPredicateAtRootConjunction({ predicate, predicateGroups }) &&
      (!isDefined(predicate.workspaceMemberFieldMetadataId) ||
        (isDefined(workspaceMember) &&
          !isDefined(workspaceMember.deletedAt) &&
          canCopyMemberField(
            request,
            predicate.workspaceMemberFieldMetadataId,
          ))),
  );

  if (!isNonEmptyArray(candidates)) {
    return;
  }

  const { flatFieldMetadataMaps } = metadataMaps;
  const memberFieldValues = buildMemberFieldValuesOrThrow({
    workspaceMember,
    predicates: candidates,
    flatFieldMetadataMaps,
  });
  const defaults: Record<string, unknown> = {};

  for (const predicate of candidates) {
    const field = findFlatEntityByIdInFlatEntityMaps({
      flatEntityMaps: flatFieldMetadataMaps,
      flatEntityId: predicate.fieldMetadataId,
    });
    const column = findRlsFieldColumnName(field);

    if (
      field?.isActive !== true ||
      field.isSystem ||
      field.objectMetadataId !== objectMetadataId ||
      !DEFAULTABLE_FIELD_TYPES.has(field.type) ||
      isNonEmptyArray(field.disabledFieldPermissionActions) ||
      isFormulaFieldMetadata(field) ||
      !isDefined(column)
    ) {
      continue;
    }

    const filter: unknown = buildPredicateRecordFilter({
      predicate,
      memberFieldValues,
      currentWorkspaceMemberId: workspaceMember?.id,
      ...metadataMaps,
    });
    const condition = isPlainObject(filter) ? filter[column] : undefined;

    if (!isPlainObject(condition)) {
      continue;
    }

    const value: unknown =
      Array.isArray(condition.in) && condition.in.length === 1
        ? condition.in[0]
        : condition.eq;

    if (isString(value) || isNumber(value) || isBoolean(value)) {
      defaults[column] = value;
    }
  }

  return Object.keys(defaults).length > 0 ? defaults : undefined;
};
