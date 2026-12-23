import { gql } from '@apollo/client';

import { RUN_IDENTITY_DESCRIPTION_FRAGMENT } from '@/workflow/run-identity/graphql/fragments/runIdentityDescriptionFragment';

export const GET_CORE_WORKFLOW = gql`
  ${RUN_IDENTITY_DESCRIPTION_FRAGMENT}
  query GetCoreWorkflow($coreWorkflowId: UUID!) {
    coreWorkflow: coreWorkflowById(coreWorkflowId: $coreWorkflowId) {
      id
      name
      statuses
      lastPublishedCoreWorkflowVersionId
      applicationId
      workspaceWorkflowId
      isPrivate
      canChangeVisibility
      runsAs {
        ...RunIdentityDescriptionFragment
      }
      createdAt
      updatedAt
    }
  }
`;
