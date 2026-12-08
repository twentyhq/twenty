import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export type DashboardDateFilterValue = Pick<
  PageLayoutFilterDefaultValue,
  'operand' | 'value'
>;
