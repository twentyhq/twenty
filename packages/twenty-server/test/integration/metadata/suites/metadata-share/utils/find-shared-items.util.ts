/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

export const findSharedItems = ({
  token,
  ...principal
}: {
  token?: string;
  workspaceMemberId?: string;
  roleId?: string;
}) =>
  makeMetadataApiRequest(
    {
      query: gql`
        query SharedItems($principal: RecordSharePrincipalInput!) {
          sharedItems(principal: $principal) {
            metadataName
            metadataId
            label
            ownerWorkspaceMemberId
            principalType
            principalId
            accessLevel
          }
        }
      `,
      variables: { principal },
    },
    token,
  );
