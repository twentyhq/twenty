import { gql } from '@apollo/client';

export const RUN_CORE_WORKFLOW_AS_ME = gql`
  mutation RunCoreWorkflowAsMe($input: RunCoreWorkflowAsMeInput!) {
    runCoreWorkflowAsMe(input: $input)
  }
`;
