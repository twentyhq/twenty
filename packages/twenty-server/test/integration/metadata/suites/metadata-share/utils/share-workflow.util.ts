/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const shareWorkflow = ({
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
        mutation SetMetadataShare(
          $metadata: ShareableMetadataInput!
          $principal: RecordSharePrincipalInput!
        ) {
          setMetadataShare(metadata: $metadata, principal: $principal) {
            shares {
              principalType
              principalId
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
