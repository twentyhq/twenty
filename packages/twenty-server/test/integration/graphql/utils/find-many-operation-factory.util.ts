import gql from 'graphql-tag';
import { capitalize } from 'twenty-shared/utils';

type FindManyOperationFactoryParams = {
  objectMetadataSingularName: string;
  objectMetadataPluralName: string;
  gqlFields: string;
  filter?: object;
  orderBy?: object;
  after?: string;
  before?: string;
  first?: number;
  last?: number;
  viewId?: string;
};

export const findManyOperationFactory = ({
  objectMetadataSingularName,
  objectMetadataPluralName,
  gqlFields,
  filter = {},
  orderBy = {},
  after,
  before,
  first,
  last,
  viewId,
}: FindManyOperationFactoryParams) => ({
  query: gql`
    query ${capitalize(objectMetadataPluralName)}($filter: ${capitalize(objectMetadataSingularName)}FilterInput, $orderBy: [${capitalize(objectMetadataSingularName)}OrderByInput], $after: String, $before: String, $first: Int, $last: Int, $viewId: UUID) {
      ${objectMetadataPluralName}(filter: $filter, orderBy: $orderBy, after: $after, before: $before, first: $first, last: $last, viewId: $viewId) {
        edges {
          node {
            ${gqlFields}
          }
          cursor
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
      }
    }
  `,
  variables: {
    filter,
    orderBy,
    after,
    before,
    first,
    last,
    viewId,
  },
});
