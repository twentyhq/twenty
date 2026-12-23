import { gql } from '@apollo/client';

export const GET_CORE_WORKFLOWS_WITHOUT_RUN_IDENTITY = gql`
  query GetCoreWorkflowsWithoutRunIdentity {
    coreWorkflowsWithoutRunIdentity {
      workflows {
        id
        name
      }
    }
  }
`;
