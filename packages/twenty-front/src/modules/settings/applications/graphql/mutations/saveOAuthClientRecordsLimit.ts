import { gql } from '@apollo/client';

import { OAUTH_CLIENT_RECORDS_LIMIT_FRAGMENT } from '@/applications/graphql/fragments/oAuthClientRecordsLimitFragment';

export const SAVE_OAUTH_CLIENT_RECORDS_LIMIT = gql`
  ${OAUTH_CLIENT_RECORDS_LIMIT_FRAGMENT}
  mutation SaveOAuthClientRecordsLimit(
    $input: SaveOAuthClientRecordsLimitInput!
  ) {
    saveOAuthClientRecordsLimit(input: $input) {
      id
      oAuthClientRecordsLimit {
        ...OAuthClientRecordsLimitFields
      }
    }
  }
`;
