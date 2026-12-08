/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const shareWorkflow = ({
  coreWorkflowId,
  token,
  ...sharedWithPrincipalArgs
}: {
  coreWorkflowId: string;
  token?: string;
  sharedWithUserWorkspaceId?: string;
  sharedWithRoleId?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation SetMetadataShare(
          $metadata: ShareableMetadataInput!
          $sharedWithUserWorkspaceId: UUID
          $sharedWithRoleId: UUID
        ) {
          setMetadataShare(
            metadata: $metadata
            sharedWithUserWorkspaceId: $sharedWithUserWorkspaceId
            sharedWithRoleId: $sharedWithRoleId
          ) {
            shares {
              sharedWithUserWorkspaceId
              sharedWithRoleId
            }
          }
        }
      `,
      variables: {
        metadata: { metadataName: 'WORKFLOW', metadataId: coreWorkflowId },
        ...sharedWithPrincipalArgs,
      },
    },
    token,
  );
