import { gql } from '@apollo/client';

import { RUN_IDENTITY_DESCRIPTION_FRAGMENT } from '@/workflow/run-identity/graphql/fragments/runIdentityDescriptionFragment';

export const GET_CORE_WORKFLOW_RUN_IDENTITY = gql`
  ${RUN_IDENTITY_DESCRIPTION_FRAGMENT}
  query GetCoreWorkflowRunIdentity($workflowRunId: UUID!) {
    coreWorkflowRunIdentity(workflowRunId: $workflowRunId) {
      ...RunIdentityDescriptionFragment
    }
  }
`;
