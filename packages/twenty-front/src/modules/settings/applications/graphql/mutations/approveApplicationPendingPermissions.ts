import { gql } from '@apollo/client';
import { APPLICATION_PENDING_PERMISSIONS_FRAGMENT } from '@/settings/applications/graphql/fragments/applicationPendingPermissionsFragment';

export const APPROVE_APPLICATION_PENDING_PERMISSIONS = gql`
  ${APPLICATION_PENDING_PERMISSIONS_FRAGMENT}
  mutation ApproveApplicationPendingPermissions(
    $applicationId: UUID!
    $applicationVersion: String!
  ) {
    approveApplicationPendingPermissions(
      applicationId: $applicationId
      applicationVersion: $applicationVersion
    ) {
      id
      pendingPermissions {
        ...ApplicationPendingPermissionsFields
      }
    }
  }
`;
