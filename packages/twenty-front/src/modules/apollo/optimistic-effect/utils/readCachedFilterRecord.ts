import { isReference, type Reference } from '@apollo/client';
import { type FieldFunctionOptions } from '@apollo/client/cache';
import { isNull, isUndefined } from '@sniptt/guards';
import { type RecordGqlFields } from 'twenty-shared/types';
import {
  computeRelationGqlFieldJoinColumnName,
  isDefined,
} from 'twenty-shared/utils';

import { isCachedRelationConnectionComplete } from '@/apollo/optimistic-effect/utils/isCachedRelationConnectionComplete';
import { type RecordGqlRefConnection } from '@/object-record/cache/types/RecordGqlRefConnection';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { isRecordGqlFieldsNode } from '@/object-record/graphql/utils/isRecordGraphlFieldsNode';

export const readCachedFilterRecord = ({
  node,
  fields,
  readField,
  recordsBeforeUpdateByReference,
  shouldReadValuesBeforeUpdate,
}: {
  node: Reference;
  fields: RecordGqlFields;
  readField: FieldFunctionOptions['readField'];
  recordsBeforeUpdateByReference: ReadonlyMap<string, RecordGqlNode>;
  shouldReadValuesBeforeUpdate: boolean;
}) => {
  const readValue = (fieldName: string, reference: Reference) => {
    const valueBeforeUpdate = shouldReadValuesBeforeUpdate
      ? recordsBeforeUpdateByReference.get(reference.__ref)?.[fieldName]
      : undefined;

    return isUndefined(valueBeforeUpdate)
      ? readField(fieldName, reference)
      : valueBeforeUpdate;
  };

  const record: Record<string, unknown> = {};
  let isAffected = recordsBeforeUpdateByReference.has(node.__ref);

  for (const [name, selection] of Object.entries(fields)) {
    if (!isRecordGqlFieldsNode(selection)) {
      const value = readValue(name, node);
      if (isUndefined(value)) {
        return;
      }

      record[name] = value;
      continue;
    }

    const relationValue = readField<Reference | RecordGqlRefConnection | null>(
      name,
      node,
    );
    if (isUndefined(relationValue)) {
      return;
    }

    if (isNull(relationValue) || isReference(relationValue)) {
      const joinColumn = computeRelationGqlFieldJoinColumnName({ name });
      const foreignKey = readField(joinColumn, node);
      const relatedId = isNull(relationValue)
        ? null
        : readField('id', relationValue);
      if (!isUndefined(foreignKey) && foreignKey !== relatedId) {
        return;
      }
    }

    if (isNull(relationValue)) {
      record[name] = null;
      continue;
    }

    if (
      !isReference(relationValue) &&
      (!isDefined(relationValue.edges) ||
        !isCachedRelationConnectionComplete(relationValue))
    ) {
      return;
    }

    const references = isReference(relationValue)
      ? [relationValue]
      : relationValue.edges.map((edge) => edge.node);

    const fieldNames = Object.keys(selection);
    const relatedRecords = [];
    for (const reference of references) {
      isAffected ||= recordsBeforeUpdateByReference.has(reference.__ref);
      const relatedRecord: Record<string, unknown> = {};
      for (const fieldName of fieldNames) {
        const fieldValue = readValue(fieldName, reference);
        if (isUndefined(fieldValue)) {
          return;
        }
        relatedRecord[fieldName] = fieldValue;
      }
      relatedRecords.push(relatedRecord);
    }
    record[name] = isReference(relationValue)
      ? relatedRecords[0]
      : relatedRecords;
  }

  return isAffected ? record : undefined;
};
