import { gql } from '@apollo/client';
import { APPLICATION_FRAGMENT } from '@/applications/graphql/fragments/applicationFragment';
import { OAUTH_CLIENT_RECORDS_LIMIT_FRAGMENT } from '@/applications/graphql/fragments/oAuthClientRecordsLimitFragment';
import { APPLICATION_PENDING_PERMISSIONS_FRAGMENT } from '@/settings/applications/graphql/fragments/applicationPendingPermissionsFragment';

export const FIND_ONE_APPLICATION = gql`
  ${APPLICATION_FRAGMENT}
  ${OAUTH_CLIENT_RECORDS_LIMIT_FRAGMENT}
  ${APPLICATION_PENDING_PERMISSIONS_FRAGMENT}
  query FindOneApplication($id: UUID!) {
    findOneApplication(id: $id) {
      ...ApplicationFields
      isUninstallBlockedByOtherWorkspaceInstallations
      grantRoleId
      oAuthClientRecordsLimit {
        ...OAuthClientRecordsLimitFields
      }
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
    }
  }
`;
