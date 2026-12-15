import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export type DashboardFilterKind = Pick<
  PageLayoutFilter,
  'type' | 'targetObjectMetadataId'
>;
