import { gql } from '@apollo/client';

export const GET_CORE_WORKFLOWS_RUNNING_AS = gql`
  query GetCoreWorkflowsRunningAs($workspaceMemberId: UUID!) {
    coreWorkflowsRunningAs(workspaceMemberId: $workspaceMemberId) {
      workflows {
        id
        name
      }
      hiddenCount
    }
  }
`;
