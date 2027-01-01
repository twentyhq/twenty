import {
  type PageFilterValueInput,
  type PageLayoutFilterBinding,
} from '~/generated-metadata/graphql';

export type DashboardWidgetFilterValue = PageFilterValueInput &
  Pick<
    PageLayoutFilterBinding,
    'fieldMetadataId' | 'relationTargetFieldMetadataId' | 'subFieldName'
  >;
