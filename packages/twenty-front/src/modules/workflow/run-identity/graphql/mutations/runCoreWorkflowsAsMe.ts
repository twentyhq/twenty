import { gql } from '@apollo/client';

export const RUN_CORE_WORKFLOWS_AS_ME = gql`
  mutation RunCoreWorkflowsAsMe($input: RunCoreWorkflowsAsMeInput!) {
    runCoreWorkflowsAsMe(input: $input)
  }
`;
