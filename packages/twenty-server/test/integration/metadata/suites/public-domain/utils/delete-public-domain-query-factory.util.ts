import gql from 'graphql-tag';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';

import { type PublicDomainInput } from 'src/engine/core-modules/public-domain/dtos/public-domain.input';

export const deletePublicDomainQueryFactory = ({
  input,
}: PerformMetadataQueryParams<PublicDomainInput>) => ({
  query: gql`
    mutation DeletePublicDomain($domain: String!) {
      deletePublicDomain(domain: $domain)
    }
  `,
  variables: {
    domain: input.domain,
  },
});
