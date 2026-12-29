import gql from 'graphql-tag';

export const updatePasswordViaResetTokenOperationFactory = ({
  passwordResetToken,
  newPassword,
}: {
  passwordResetToken: string;
  newPassword: string;
}) => ({
  query: gql`
    mutation UpdatePasswordViaResetToken(
      $passwordResetToken: String!
      $newPassword: String!
    ) {
      updatePasswordViaResetToken(
        passwordResetToken: $passwordResetToken
        newPassword: $newPassword
      ) {
        success
      }
    }
  `,
  variables: { passwordResetToken, newPassword },
});
