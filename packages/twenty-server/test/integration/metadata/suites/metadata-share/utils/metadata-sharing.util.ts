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
              sharedToUserWorkspaceId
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
          $sharedToUserWorkspaceId: UUID!
        ) {
          setMetadataShare(
            metadata: $metadata
            sharedToUserWorkspaceId: $sharedToUserWorkspaceId
          ) {
            shares {
              sharedToUserWorkspaceId
            }
          }
        }
      `,
      variables: {
        metadata: buildWorkflowMetadata(coreWorkflowId),
        sharedToUserWorkspaceId: userWorkspaceId,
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
          $sharedToUserWorkspaceId: UUID!
        ) {
          removeMetadataShare(
            metadata: $metadata
            sharedToUserWorkspaceId: $sharedToUserWorkspaceId
          ) {
            shares {
              sharedToUserWorkspaceId
            }
          }
        }
      `,
      variables: {
        metadata: buildWorkflowMetadata(coreWorkflowId),
        sharedToUserWorkspaceId: userWorkspaceId,
      },
    },
    token,
  );
