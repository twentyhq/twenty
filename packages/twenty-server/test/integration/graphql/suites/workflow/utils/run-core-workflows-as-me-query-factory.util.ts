import gql from 'graphql-tag';

export const runCoreWorkflowsAsMeQueryFactory = ({
  coreWorkflowIds,
}: {
  coreWorkflowIds: string[];
}) => ({
  query: gql`
    mutation RunCoreWorkflowsAsMe($input: RunCoreWorkflowsAsMeInput!) {
      runCoreWorkflowsAsMe(input: $input)
    }
  `,
  variables: { input: { coreWorkflowIds } },
});
