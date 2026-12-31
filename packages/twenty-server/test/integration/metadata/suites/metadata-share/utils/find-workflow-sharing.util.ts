/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const findWorkflowSharing = ({
  coreWorkflowId,
  token,
}: {
  coreWorkflowId: string;
  token?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        query MetadataSharing($metadata: ShareableMetadataInput!) {
          metadataSharing(metadata: $metadata) {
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
      },
    },
    token,
  );
