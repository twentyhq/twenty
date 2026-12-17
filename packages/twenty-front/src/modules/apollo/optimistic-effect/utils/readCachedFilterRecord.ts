import { isReference, type Reference } from '@apollo/client';
import { type FieldFunctionOptions } from '@apollo/client/cache';
import { isNull, isUndefined } from '@sniptt/guards';
import { QUERY_MAX_RECORDS_FROM_RELATION } from 'twenty-shared/constants';
import { type RecordGqlFields } from 'twenty-shared/types';
import {
  computeRelationGqlFieldJoinColumnName,
  isDefined,
} from 'twenty-shared/utils';

import { type RecordGqlRefConnection } from '@/object-record/cache/types/RecordGqlRefConnection';
import { isRecordGqlFieldsNode } from '@/object-record/graphql/utils/isRecordGraphlFieldsNode';

export const readCachedFilterRecord = ({
  node,
  fields,
  readField,
  updatedReferences,
}: {
  node: Reference;
  fields: RecordGqlFields;
  readField: FieldFunctionOptions['readField'];
  updatedReferences: Set<string>;
}) => {
  const record: Record<string, unknown> = {};
  let isAffected = updatedReferences.has(node.__ref);

  for (const [name, selection] of Object.entries(fields)) {
    const value = readField<Reference | RecordGqlRefConnection | null>(
      name,
      node,
    );
    if (isUndefined(value)) {
      return;
    }

    if (!isRecordGqlFieldsNode(selection)) {
      record[name] = value;
      continue;
    }

    if (isNull(value) || isReference(value)) {
      const joinColumn = computeRelationGqlFieldJoinColumnName({ name });
      const foreignKey = readField(joinColumn, node);
      const relatedId = isNull(value) ? null : readField('id', value);
      if (!isUndefined(foreignKey) && foreignKey !== relatedId) {
        return;
      }
    }

    if (isNull(value)) {
      record[name] = null;
      continue;
    }

    const references = isReference(value)
      ? [value]
      : value.edges?.map((edge) => edge.node);
    if (
      !isDefined(references) ||
      (!isReference(value) &&
        (value.pageInfo?.hasNextPage ||
          references.length < (value.totalCount ?? 0) ||
          (!isDefined(value.totalCount) &&
            references.length >= QUERY_MAX_RECORDS_FROM_RELATION)))
    ) {
      return;
    }

    const fieldNames = Object.keys(selection);
    const relatedRecords = [];
    for (const reference of references) {
      isAffected ||= updatedReferences.has(reference.__ref);
      const relatedRecord: Record<string, unknown> = {};
      for (const fieldName of fieldNames) {
        const fieldValue = readField(fieldName, reference);
        if (isUndefined(fieldValue)) {
          return;
        }
        relatedRecord[fieldName] = fieldValue;
      }
      relatedRecords.push(relatedRecord);
    }
    record[name] = isReference(value) ? relatedRecords[0] : relatedRecords;
  }

  return isAffected ? record : undefined;
};
