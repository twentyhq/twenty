import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { getRelationAggregateRecordKey } from '@/object-record/cache/utils/getRelationAggregateRecordKey';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  isDefined,
  isRelationWithArgumentsResponseKey,
} from 'twenty-shared/utils';

export const getRecordFromRecordNode = <T extends ObjectRecord>({
  recordNode,
}: {
  recordNode: RecordGqlNode;
}): T => {
  const { id, __typename } = recordNode;

  return {
    ...Object.fromEntries(
      Object.entries(recordNode).flatMap(([fieldName, value]) => {
        if (
          !isDefined(value) ||
          Array.isArray(value) ||
          typeof value !== 'object'
        ) {
          return [[fieldName, value]];
        }

        const hasEdges = isDefined(value.edges);
        const isScopedConnection =
          !isDefined(value.id) &&
          isString(value.__typename) &&
          value.__typename.endsWith(doNotTranslate('Connection')) &&
          isRelationWithArgumentsResponseKey(fieldName);

        if (!hasEdges && !isScopedConnection) {
          return [
            [fieldName, getRecordFromRecordNode<T>({ recordNode: value })],
          ];
        }

        const {
          edges: _edges,
          pageInfo: _pageInfo,
          __typename: _typename,
          ...aggregateValues
        } = value;

        const aggregateEntries = Object.entries(aggregateValues).map(
          ([aggregateGqlFieldName, aggregateValue]) => [
            getRelationAggregateRecordKey({
              relationRecordKey: fieldName,
              aggregateGqlFieldName,
            }),
            aggregateValue,
          ],
        );

        if (!hasEdges) {
          return aggregateEntries;
        }

        return [
          [
            fieldName,
            getRecordsFromRecordConnection({ recordConnection: value }),
          ],
          ...aggregateEntries,
        ];
      }),
    ),
    // Only adds `id` and `__typename` if they exist.
    // RawJson field value passes through this method and does not have `id` or `__typename`.
    // This prevents adding an undefined `id` and `__typename` to the RawJson field value,
    // which is invalid JSON.
    ...(isDefined(id) ? { id } : {}),
    ...(isDefined(__typename) ? { __typename } : {}),
  } as T;
};
