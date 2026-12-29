import { gql } from '@apollo/client';

import { OAUTH_CLIENT_RECORDS_LIMIT_FRAGMENT } from '@/applications/graphql/fragments/oAuthClientRecordsLimitFragment';

export const FIND_OAUTH_CLIENT_RECORDS_LIMITS = gql`
  ${OAUTH_CLIENT_RECORDS_LIMIT_FRAGMENT}
  query FindOAuthClientRecordsLimits {
    currentWorkspace {
      id
      installedApplications {
        id
        applicationRegistrationId
        oAuthClientRecordsLimit {
          ...OAuthClientRecordsLimitFields
        }
      }
    }
  }
`;
