import { ApolloLink } from '@apollo/client';
import { BatchLink } from '@apollo/client/link/batch';
import { createOperation } from '@apollo/client/link/utils';
import { addTypenameToDocument } from '@apollo/client/utilities';
import { forkJoin, map, mergeMap, of } from 'rxjs';
import { FRONT_COMPONENT_BATCH_SIZE } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray, isValidUuid } from 'twenty-shared/utils';

import { FindFrontComponentsByIdsDocument } from '~/generated-metadata/graphql';

export const createFrontComponentBatchLink = () =>
  ApolloLink.split(
    ({ operationName, variables }) =>
      operationName === 'FindOneFrontComponent' && isValidUuid(variables.id),
    new BatchLink({
      batchInterval: 0,
      batchMax: FRONT_COMPONENT_BATCH_SIZE,
      batchKey: (operation) => {
        const { sessionGeneration, headers } = operation.getContext();

        return JSON.stringify([sessionGeneration, headers]);
      },
      batchHandler: (operations, [forward]) => {
        const [firstOperation] = operations;

        if (operations.length === 1) {
          return forward(firstOperation).pipe(map((result) => [result]));
        }

        const batch = createOperation(
          {
            query: addTypenameToDocument(FindFrontComponentsByIdsDocument),
            variables: { ids: operations.map(({ variables }) => variables.id) },
            context: firstOperation.getContext(),
          },
          { client: firstOperation.client },
        );

        return forward(batch).pipe(
          mergeMap(({ data, errors }) => {
            if (isDefined(data) && isNonEmptyArray(errors)) {
              return forkJoin(
                operations.map((operation) => forward(operation)),
              );
            }

            return of(
              operations.map((_, index) => ({
                data: {
                  frontComponent: data?.frontComponentsByIds?.[index] ?? null,
                },
                errors,
              })),
            );
          }),
        );
      },
    }),
  );
