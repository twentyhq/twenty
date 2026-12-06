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

const buildWorkflowTarget = (coreWorkflowId: string) => ({
  metadataName: 'WORKFLOW',
  entityId: coreWorkflowId,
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
        query MetadataSharing($target: MetadataShareTargetInput!) {
          metadataSharing(target: $target) {
            shares {
              principalType
              principalId
            }
          }
        }
      `,
      variables: { target: buildWorkflowTarget(coreWorkflowId) },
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
          $target: MetadataShareTargetInput!
          $principal: MetadataSharePrincipalInput!
        ) {
          setMetadataShare(target: $target, principal: $principal) {
            shares {
              principalType
              principalId
            }
          }
        }
      `,
      variables: {
        target: buildWorkflowTarget(coreWorkflowId),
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
          $target: MetadataShareTargetInput!
          $principal: MetadataSharePrincipalInput!
        ) {
          removeMetadataShare(target: $target, principal: $principal) {
            shares {
              principalType
              principalId
            }
          }
        }
      `,
      variables: {
        target: buildWorkflowTarget(coreWorkflowId),
        principal: buildMemberPrincipal(userWorkspaceId),
      },
    },
    token,
  );
