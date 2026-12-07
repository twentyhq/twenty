/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

type WorkflowSharingArgs = {
  coreWorkflowId: string;
  token?: string;
};

type WorkflowShareArgs = WorkflowSharingArgs & {
  userWorkspaceId: string;
};

const buildWorkflowMetadata = (coreWorkflowId: string) => ({
  metadataName: 'WORKFLOW',
  metadataId: coreWorkflowId,
});

const buildMemberPrincipal = (userWorkspaceId: string) => ({
  principalType: 'USER_WORKSPACE',
  principalId: userWorkspaceId,
});

export const findWorkflowSharing = ({
  coreWorkflowId,
  token,
}: WorkflowSharingArgs) =>
  makeMetadataApiRequest(
    {
      query: gql`
        query MetadataSharing($metadata: ShareableMetadataInput!) {
          metadataSharing(metadata: $metadata) {
            shares {
              principalType
              principalId
            }
          }
        }
      `,
      variables: { metadata: buildWorkflowMetadata(coreWorkflowId) },
    },
    token,
  );

export const shareWorkflowWithMember = ({
  coreWorkflowId,
  userWorkspaceId,
  token,
}: WorkflowShareArgs) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation SetMetadataShare(
          $metadata: ShareableMetadataInput!
          $principal: MetadataSharePrincipalInput!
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
        metadata: buildWorkflowMetadata(coreWorkflowId),
        principal: buildMemberPrincipal(userWorkspaceId),
      },
    },
    token,
  );

export const unshareWorkflowWithMember = ({
  coreWorkflowId,
  userWorkspaceId,
  token,
}: WorkflowShareArgs) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation RemoveMetadataShare(
          $metadata: ShareableMetadataInput!
          $principal: MetadataSharePrincipalInput!
        ) {
          removeMetadataShare(metadata: $metadata, principal: $principal) {
            shares {
              principalType
              principalId
            }
          }
        }
      `,
      variables: {
        metadata: buildWorkflowMetadata(coreWorkflowId),
        principal: buildMemberPrincipal(userWorkspaceId),
      },
    },
    token,
  );
