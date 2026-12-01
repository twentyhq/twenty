import {
  getRelationAggregateRecordKey,
  isPlainObject,
} from 'twenty-shared/utils';

// The CSV reads a connection's records as a list and its aggregates beside it, as the front stores them
export const toRecordExportRow = ({
  node,
  connectionResponseKeys,
}: {
  node: Record<string, unknown>;
  connectionResponseKeys: string[];
}): Record<string, unknown> => ({
  ...node,
  ...Object.fromEntries(
    connectionResponseKeys.flatMap((responseKey) => {
      const connection = node[responseKey];

      if (!isPlainObject(connection)) {
        return [[responseKey, []]];
      }

      const {
        edges,
        pageInfo: _pageInfo,
        __typename: _typename,
        ...aggregateValues
      } = connection;

      return [
        [
          responseKey,
          Array.isArray(edges)
            ? edges.map((edge) => (isPlainObject(edge) ? edge.node : undefined))
            : [],
        ],
        ...Object.entries(aggregateValues).map(
          ([aggregateGqlFieldName, aggregateValue]) => [
            getRelationAggregateRecordKey({
              relationRecordKey: responseKey,
              aggregateGqlFieldName,
            }),
            aggregateValue,
          ],
        ),
      ];
    }),
  ),
});
