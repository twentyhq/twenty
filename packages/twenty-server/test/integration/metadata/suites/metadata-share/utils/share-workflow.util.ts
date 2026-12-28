/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { RecordShareAccessLevel } from 'twenty-shared/types';

export const shareWorkflow = ({
  coreWorkflowId,
  accessLevel = RecordShareAccessLevel.READ_WRITE,
  token,
  ...principal
}: {
  coreWorkflowId: string;
  accessLevel?: RecordShareAccessLevel;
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
          $accessLevel: RecordShareAccessLevel!
        ) {
          setMetadataShare(
            metadata: $metadata
            principal: $principal
            accessLevel: $accessLevel
          ) {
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
        accessLevel,
      },
    },
    token,
  );
