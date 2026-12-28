import { isReference, type Reference } from '@apollo/client';
import { type FieldFunctionOptions } from '@apollo/client/cache';
import { isNull, isUndefined } from '@sniptt/guards';
import { type RecordGqlFields } from 'twenty-shared/types';
import {
  computeRelationGqlFieldJoinColumnName,
  isDefined,
} from 'twenty-shared/utils';

import { isCachedRelationConnectionKnownToBeComplete } from '@/apollo/optimistic-effect/utils/isCachedRelationConnectionKnownToBeComplete';
import { type RecordGqlRefConnection } from '@/object-record/cache/types/RecordGqlRefConnection';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { isRecordGqlFieldsNode } from '@/object-record/graphql/utils/isRecordGraphlFieldsNode';

export const readAffectedRecordWithFilterFieldsFromCache = ({
  recordReference,
  gqlFieldsNeededByFilter,
  readField,
  updatedRecordReferences,
  recordsOverridingCacheByReference,
}: {
  recordReference: Reference;
  gqlFieldsNeededByFilter: RecordGqlFields;
  readField: FieldFunctionOptions['readField'];
  updatedRecordReferences: ReadonlySet<string>;
  recordsOverridingCacheByReference: ReadonlyMap<string, RecordGqlNode>;
}) => {
  const readOverriddenOrCachedFieldValue = ({
    fieldName,
    reference,
  }: {
    fieldName: string;
    reference: Reference;
  }) => {
    const overriddenFieldValue = recordsOverridingCacheByReference.get(
      reference.__ref,
    )?.[fieldName];

    return isUndefined(overriddenFieldValue)
      ? readField(fieldName, reference)
      : overriddenFieldValue;
  };

  const recordWithFilterFields: Record<string, unknown> = {};
  let isAffectedByUpdate = updatedRecordReferences.has(recordReference.__ref);

  for (const [fieldName, fieldSelection] of Object.entries(
    gqlFieldsNeededByFilter,
  )) {
    if (!isRecordGqlFieldsNode(fieldSelection)) {
      const fieldValue = readOverriddenOrCachedFieldValue({
        fieldName,
        reference: recordReference,
      });
      if (isUndefined(fieldValue)) {
        return;
      }

      recordWithFilterFields[fieldName] = fieldValue;
      continue;
    }

    const cachedRelationValue = readField<
      Reference | RecordGqlRefConnection | null
    >(fieldName, recordReference);
    if (isUndefined(cachedRelationValue)) {
      return;
    }

    if (isNull(cachedRelationValue) || isReference(cachedRelationValue)) {
      const foreignKey = readField(
        computeRelationGqlFieldJoinColumnName({ name: fieldName }),
        recordReference,
      );
      const relatedRecordId = isNull(cachedRelationValue)
        ? null
        : readField('id', cachedRelationValue);
      if (!isUndefined(foreignKey) && foreignKey !== relatedRecordId) {
        return;
      }
    }

    if (isNull(cachedRelationValue)) {
      recordWithFilterFields[fieldName] = null;
      continue;
    }

    if (
      !isReference(cachedRelationValue) &&
      (!isDefined(cachedRelationValue.edges) ||
        !isCachedRelationConnectionKnownToBeComplete(cachedRelationValue))
    ) {
      return;
    }

    const relatedRecordReferences = isReference(cachedRelationValue)
      ? [cachedRelationValue]
      : cachedRelationValue.edges.map((edge) => edge.node);

    const relatedFieldNames = Object.keys(fieldSelection);
    const relatedRecords = [];
    for (const relatedRecordReference of relatedRecordReferences) {
      isAffectedByUpdate ||= updatedRecordReferences.has(
        relatedRecordReference.__ref,
      );
      const relatedRecord: Record<string, unknown> = {};
      for (const relatedFieldName of relatedFieldNames) {
        const relatedFieldValue = readOverriddenOrCachedFieldValue({
          fieldName: relatedFieldName,
          reference: relatedRecordReference,
        });
        if (isUndefined(relatedFieldValue)) {
          return;
        }
        relatedRecord[relatedFieldName] = relatedFieldValue;
      }
      relatedRecords.push(relatedRecord);
    }
    recordWithFilterFields[fieldName] = isReference(cachedRelationValue)
      ? relatedRecords[0]
      : relatedRecords;
  }

  return isAffectedByUpdate ? recordWithFilterFields : undefined;
};
