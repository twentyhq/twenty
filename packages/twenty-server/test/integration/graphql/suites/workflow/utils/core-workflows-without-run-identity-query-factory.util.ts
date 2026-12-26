import gql from 'graphql-tag';

export const coreWorkflowsWithoutRunIdentityQueryFactory = () => ({
  query: gql`
    query CoreWorkflowsWithoutRunIdentity {
      coreWorkflowsWithoutRunIdentity {
        workflows {
          id
        }
      }
    }
  `,
});
