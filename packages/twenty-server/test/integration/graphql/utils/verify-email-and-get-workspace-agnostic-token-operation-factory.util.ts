import gql from 'graphql-tag';

export const verifyEmailAndGetWorkspaceAgnosticTokenOperationFactory = ({
  email,
  emailVerificationToken,
}: {
  email: string;
  emailVerificationToken: string;
}) => ({
  query: gql`
    mutation VerifyEmailAndGetWorkspaceAgnosticToken(
      $email: String!
      $emailVerificationToken: String!
    ) {
      verifyEmailAndGetWorkspaceAgnosticToken(
        email: $email
        emailVerificationToken: $emailVerificationToken
      ) {
        tokens {
          accessOrWorkspaceAgnosticToken {
            token
          }
        }
      }
    }
  `,
  variables: { email, emailVerificationToken },
});
