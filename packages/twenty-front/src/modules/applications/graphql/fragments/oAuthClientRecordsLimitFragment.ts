import { gql } from '@apollo/client';

export const OAUTH_CLIENT_RECORDS_LIMIT_FRAGMENT = gql`
  fragment OAuthClientRecordsLimitFields on OAuthClientRecordsLimit {
    canReadAllRecords
    canCreateAllRecords
    canUpdateAllRecords
    canSoftDeleteAllRecords
    canDestroyAllRecords
    objects {
      objectUniversalIdentifier
      canReadAllRecords
      canCreateAllRecords
      canUpdateAllRecords
      canSoftDeleteAllRecords
      canDestroyAllRecords
    }
  }
`;
