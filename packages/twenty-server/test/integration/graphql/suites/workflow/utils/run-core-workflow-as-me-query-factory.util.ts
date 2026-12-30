import gql from 'graphql-tag';

export const runCoreWorkflowAsMeQueryFactory = ({
  coreWorkflowId,
}: {
  coreWorkflowId: string;
}) => ({
  query: gql`
    mutation RunCoreWorkflowAsMe($input: RunCoreWorkflowAsMeInput!) {
      runCoreWorkflowAsMe(input: $input)
    }
  `,
  variables: { input: { coreWorkflowId } },
});
