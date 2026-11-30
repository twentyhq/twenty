import { APPLICATION_HEALTH_CHECK_RESULT_FRAGMENT } from '@/applications/graphql/fragments/applicationHealthCheckResultFragment';
import { gql } from '@apollo/client';

export const RUN_CONNECTION_CHECKS = gql`
  ${APPLICATION_HEALTH_CHECK_RESULT_FRAGMENT}
  mutation RunConnectionChecks($applicationId: UUID!) {
    runConnectionChecks(applicationId: $applicationId) {
      connectedAccountId
      result {
        ...ApplicationHealthCheckResultFields
      }
    }
  }
`;
