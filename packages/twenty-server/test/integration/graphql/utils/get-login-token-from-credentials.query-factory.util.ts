import { gql } from 'graphql-tag';

export type GetLoginTokenFromCredentialsFactoryInput = {
  email: string;
  password: string;
  origin: string;
  workspacePersonalInviteToken?: string;
};

export const getLoginTokenFromCredentialsQueryFactory = ({
  email,
  password,
  origin,
  workspacePersonalInviteToken,
}: GetLoginTokenFromCredentialsFactoryInput) => {
  return {
    query: gql`
      mutation GetLoginTokenFromCredentials(
        $email: String!
        $password: String!
        $origin: String!
        $workspacePersonalInviteToken: String
      ) {
        getLoginTokenFromCredentials(
          email: $email
          password: $password
          origin: $origin
          workspacePersonalInviteToken: $workspacePersonalInviteToken
        ) {
          loginToken {
            token
          }
        }
      }
    `,
    variables: {
      email,
      password,
      origin,
      workspacePersonalInviteToken,
    },
  };
};
