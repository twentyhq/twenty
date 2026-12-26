import gql from 'graphql-tag';

export const coreWorkflowsRunningAsQueryFactory = ({
  workspaceMemberId,
}: {
  workspaceMemberId: string;
}) => ({
  query: gql`
    query CoreWorkflowsRunningAs($workspaceMemberId: UUID!) {
      coreWorkflowsRunningAs(workspaceMemberId: $workspaceMemberId) {
        workflows {
          id
        }
        hiddenCount
      }
    }
  `,
  variables: { workspaceMemberId },
});
