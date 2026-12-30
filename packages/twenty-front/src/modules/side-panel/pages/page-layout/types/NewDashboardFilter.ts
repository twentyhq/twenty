import { type PageLayoutFilter } from '~/generated-metadata/graphql';

export type NewDashboardFilter = Pick<
  PageLayoutFilter,
  'label' | 'icon' | 'type' | 'targetObjectMetadataId' | 'defaultValue'
>;
