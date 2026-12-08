/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const unshareWorkflow = ({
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
        mutation RemoveMetadataShare(
          $metadata: ShareableMetadataInput!
          $sharedWithUserWorkspaceId: UUID
          $sharedWithRoleId: UUID
        ) {
          removeMetadataShare(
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
