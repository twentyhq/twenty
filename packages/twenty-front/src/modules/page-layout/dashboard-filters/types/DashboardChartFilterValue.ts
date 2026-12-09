import {
  type PageFilterValueInput,
  type PageLayoutFilterBinding,
} from '~/generated-metadata/graphql';

export type DashboardChartFilterValue = PageFilterValueInput &
  Pick<PageLayoutFilterBinding, 'fieldMetadataId'>;
