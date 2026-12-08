/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const unshareWorkflowWithMember = ({
  coreWorkflowId,
  userWorkspaceId,
  token,
}: {
  coreWorkflowId: string;
  userWorkspaceId: string;
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation RemoveMetadataShare(
          $metadata: ShareableMetadataInput!
          $sharedWithUserWorkspaceId: UUID!
        ) {
          removeMetadataShare(
            metadata: $metadata
            sharedWithUserWorkspaceId: $sharedWithUserWorkspaceId
          ) {
            shares {
              sharedWithUserWorkspaceId
            }
          }
        }
      `,
      variables: {
        metadata: { metadataName: 'WORKFLOW', metadataId: coreWorkflowId },
        sharedWithUserWorkspaceId: userWorkspaceId,
      },
    },
    token,
  );
