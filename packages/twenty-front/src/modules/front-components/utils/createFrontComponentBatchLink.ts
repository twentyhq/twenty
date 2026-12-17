import { ApolloLink } from '@apollo/client';
import { BatchLink } from '@apollo/client/link/batch';
import { createOperation } from '@apollo/client/link/utils';
import { addTypenameToDocument } from '@apollo/client/utilities';
import { map, mergeMap, of } from 'rxjs';
import { FRONT_COMPONENT_BATCH_SIZE } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray, isValidUuid } from 'twenty-shared/utils';

import { FindFrontComponentsByIdsDocument } from '~/generated-metadata/graphql';

export const createFrontComponentBatchLink = () => {
  const batches = new BatchLink({
    batchInterval: 0,
    batchMax: FRONT_COMPONENT_BATCH_SIZE,
    batchKey: (operation) => {
      const { sessionGeneration, headers } = operation.getContext();

      return JSON.stringify([sessionGeneration, headers]);
    },
    batchHandler: (operations, [forward]) => {
      const [first] = operations;

      if (operations.length === 1) {
        return forward(first).pipe(map((result) => [result]));
      }

      const batch = createOperation(
        {
          query: addTypenameToDocument(FindFrontComponentsByIdsDocument),
          variables: { ids: operations.map(({ variables }) => variables.id) },
          context: first.getContext(),
        },
        { client: first.client },
      );

      return forward(batch).pipe(
        map((result) => {
          const components = result.data?.frontComponentsByIds;

          if (isNonEmptyArray(result.errors) || !Array.isArray(components)) {
            return operations.map(() => result);
          }

          return components.map((frontComponent) => ({
            data: { frontComponent },
          }));
        }),
      );
    },
  });

  return new ApolloLink((operation, forward) => {
    if (
      operation.operationName !== 'FindOneFrontComponent' ||
      !isValidUuid(operation.variables.id)
    ) {
      return forward(operation);
    }

    return batches.request(operation, forward).pipe(
      // Partial responses can lose error paths. Retry each widget independently.
      mergeMap((result) =>
        isDefined(result.data?.frontComponentsByIds)
          ? forward(operation)
          : of(result),
      ),
    );
  });
};
