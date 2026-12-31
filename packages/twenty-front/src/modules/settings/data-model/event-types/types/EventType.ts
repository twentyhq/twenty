import { type FindManyEventMetadataQuery } from '~/generated-metadata/graphql';

export type EventType =
  FindManyEventMetadataQuery['findManyEventMetadata'][number];
