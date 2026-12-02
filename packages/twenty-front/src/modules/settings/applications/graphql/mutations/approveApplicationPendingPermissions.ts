import { gql } from '@apollo/client';
import { APPLICATION_PENDING_PERMISSIONS_FRAGMENT } from '@/settings/applications/graphql/fragments/applicationPendingPermissionsFragment';

export const APPROVE_APPLICATION_PENDING_PERMISSIONS = gql`
  ${APPLICATION_PENDING_PERMISSIONS_FRAGMENT}
  mutation ApproveApplicationPendingPermissions($applicationId: UUID!) {
    approveApplicationPendingPermissions(applicationId: $applicationId) {
      id
      pendingPermissions {
        ...ApplicationPendingPermissionsFields
      }
    }
  }
`;
