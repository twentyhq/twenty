import gql from 'graphql-tag';

export const findManyEventMetadataQueryFactory = () => ({
  query: gql`
    query FindManyEventMetadata {
      findManyEventMetadata {
        universalIdentifier
        label
        schema
      }
    }
  `,
});
