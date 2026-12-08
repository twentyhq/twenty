import { type PageFilterValueInput } from '~/generated-metadata/graphql';

export type DashboardChartFilterValue = PageFilterValueInput & {
  fieldMetadataId: string;
};
