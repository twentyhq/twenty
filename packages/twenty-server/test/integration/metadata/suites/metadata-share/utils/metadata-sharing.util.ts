/* @license Enterprise */

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

type WorkflowSharingArgs = {
  coreWorkflowId: string;
  token?: string;
};

export type WorkflowShareRecipient = {
  sharedWithUserWorkspaceId?: string;
  sharedWithRoleId?: string;
};

type WorkflowShareArgs = WorkflowSharingArgs & WorkflowShareRecipient;

type WorkflowMemberShareArgs = WorkflowSharingArgs & {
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
              sharedWithUserWorkspaceId
              sharedWithRoleId
            }
          }
        }
      `,
      variables: { metadata: buildWorkflowMetadata(coreWorkflowId) },
    },
    token,
  );

export const shareWorkflow = ({
  coreWorkflowId,
  token,
  ...recipient
}: WorkflowShareArgs) =>
  makeMetadataApiRequest(
    {
      query: gql`
        mutation SetMetadataShare(
          $metadata: ShareableMetadataInput!
          $sharedWithUserWorkspaceId: UUID
          $sharedWithRoleId: UUID
        ) {
          setMetadataShare(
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
        metadata: buildWorkflowMetadata(coreWorkflowId),
        ...recipient,
      },
    },
    token,
  );

export const unshareWorkflow = ({
  coreWorkflowId,
  token,
  ...recipient
}: WorkflowShareArgs) =>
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
        metadata: buildWorkflowMetadata(coreWorkflowId),
        ...recipient,
      },
    },
    token,
  );

export const shareWorkflowWithMember = ({
  userWorkspaceId,
  ...args
}: WorkflowMemberShareArgs) =>
  shareWorkflow({ ...args, sharedWithUserWorkspaceId: userWorkspaceId });

export const unshareWorkflowWithMember = ({
  userWorkspaceId,
  ...args
}: WorkflowMemberShareArgs) =>
  unshareWorkflow({ ...args, sharedWithUserWorkspaceId: userWorkspaceId });
