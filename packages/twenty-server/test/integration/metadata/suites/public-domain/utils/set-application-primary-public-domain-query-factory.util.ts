import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type SetApplicationPrimaryPublicDomainInput } from 'src/engine/core-modules/public-domain/dtos/set-application-primary-public-domain.input';

const DEFAULT_PUBLIC_DOMAIN_GQL_FIELDS = `
  id
  domain
`;

export const setApplicationPrimaryPublicDomainQueryFactory = ({
  input,
  gqlFields = DEFAULT_PUBLIC_DOMAIN_GQL_FIELDS,
}: PerformMetadataQueryParams<SetApplicationPrimaryPublicDomainInput>) => ({
  query: gql`
    mutation SetApplicationPrimaryPublicDomain(
      $applicationId: String!
      $publicDomainId: String!
    ) {
      setApplicationPrimaryPublicDomain(
        applicationId: $applicationId
        publicDomainId: $publicDomainId
      ) {
        ${gqlFields}
      }
    }
  `,
  variables: {
    applicationId: input.applicationId,
    publicDomainId: input.publicDomainId,
  },
});
