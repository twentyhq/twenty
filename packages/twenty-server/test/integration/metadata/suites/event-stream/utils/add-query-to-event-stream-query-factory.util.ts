import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type AddQuerySubscriptionInput } from 'src/engine/subscriptions/dtos/add-query-subscription.input';

export const addQueryToEventStreamQueryFactory = ({
  input,
}: PerformMetadataQueryParams<AddQuerySubscriptionInput>) => ({
  query: gql`
    mutation AddQueryToEventStream($input: AddQuerySubscriptionInput!) {
      addQueryToEventStream(input: $input)
    }
  `,
  variables: {
    input,
  },
});
