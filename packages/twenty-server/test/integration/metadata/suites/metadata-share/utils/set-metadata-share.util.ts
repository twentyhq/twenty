/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';

export const setMetadataShare = ({
  metadataName,
  metadataId,
  token,
  accessLevel = MetadataShareAccessLevel.EDITOR,
  ...principal
}: {
  metadataName: 'WORKFLOW' | 'AGENT' | 'VIEW';
  metadataId: string;
  token?: string;
  accessLevel?: MetadataShareAccessLevel;
  workspaceMemberId?: string;
  roleId?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation SetMetadataShare(
          $metadata: ShareableMetadataInput!
          $principal: RecordSharePrincipalInput!
          $accessLevel: MetadataShareAccessLevel!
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
        metadata: { metadataName, metadataId },
        principal,
        accessLevel,
      },
    },
    token,
  );
