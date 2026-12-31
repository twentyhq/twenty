/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const unshareWorkflow = ({
  coreWorkflowId,
  token,
  ...principal
}: {
  coreWorkflowId: string;
  token?: string;
  workspaceMemberId?: string;
  roleId?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation RemoveMetadataShare(
          $metadata: ShareableMetadataInput!
          $principal: RecordSharePrincipalInput!
        ) {
          removeMetadataShare(metadata: $metadata, principal: $principal) {
            shares {
              principalType
              principalId
              accessLevel
            }
          }
        }
      `,
      variables: {
        metadata: { metadataName: 'WORKFLOW', metadataId: coreWorkflowId },
        principal,
      },
    },
    token,
  );
