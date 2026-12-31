import gql from 'graphql-tag';

const DEFAULT_EVENT_METADATA_GQL_FIELDS = `
  universalIdentifier
  label
  schema
`;

export const findManyEventMetadataQueryFactory = ({
  gqlFields = DEFAULT_EVENT_METADATA_GQL_FIELDS,
}: { gqlFields?: string } = {}) => ({
  query: gql`
    query FindManyEventMetadata {
      findManyEventMetadata {
        ${gqlFields}
      }
    }
  `,
});
