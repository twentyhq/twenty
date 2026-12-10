import { gql } from '@apollo/client';
import { APPLICATION_FRAGMENT } from '@/applications/graphql/fragments/applicationFragment';
import { APPLICATION_PENDING_PERMISSIONS_FRAGMENT } from '@/settings/applications/graphql/fragments/applicationPendingPermissionsFragment';

export const FIND_ONE_APPLICATION = gql`
  ${APPLICATION_FRAGMENT}
  ${APPLICATION_PENDING_PERMISSIONS_FRAGMENT}
  query FindOneApplication($id: UUID!) {
    findOneApplication(id: $id) {
      ...ApplicationFields
      isUninstallBlockedByOtherWorkspaceInstallations
      requestedIframeMediaPermissions {
        origin
        microphone
        camera
      }
      grantedIframeMediaPermissions {
        origin
        microphone
        camera
      }
      pendingPermissions {
        ...ApplicationPendingPermissionsFields
      }
      grantRoleId
      requestedPermissions {
        ...ApplicationPendingPermissionsFields
      }
    }
  }
`;
