import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

export type AuthorizeAppFactoryInput = {
  clientId: string;
  redirectUrl: string;
  codeChallenge?: string;
  scope?: string;
};

export const authorizeAppQueryFactory = ({
  input,
}: PerformMetadataQueryParams<AuthorizeAppFactoryInput>) => ({
  query: gql`
    mutation AuthorizeApp(
      $clientId: String!
      $redirectUrl: String!
      $codeChallenge: String
      $scope: String
    ) {
      authorizeApp(
        clientId: $clientId
        redirectUrl: $redirectUrl
        codeChallenge: $codeChallenge
        scope: $scope
      ) {
        redirectUrl
      }
    }
  `,
  variables: {
    clientId: input.clientId,
    redirectUrl: input.redirectUrl,
    codeChallenge: input.codeChallenge,
    scope: input.scope,
  },
});
