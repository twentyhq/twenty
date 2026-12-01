import { APPLICATION_HEALTH_CHECK_RESULT_FRAGMENT } from '@/applications/graphql/fragments/applicationHealthCheckResultFragment';
import { gql } from '@apollo/client';

export const CONNECTION_CHECKS = gql`
  ${APPLICATION_HEALTH_CHECK_RESULT_FRAGMENT}
  query ConnectionChecks($connectionProviderId: UUID!) {
    connectionChecks(connectionProviderId: $connectionProviderId) {
      connectedAccountId
      result {
        ...ApplicationHealthCheckResultFields
      }
    }
  }
`;
