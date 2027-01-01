import { type ApplicationPlanPriceInclusion } from '~/generated-metadata/graphql';

export type PlanPriceInclusion = Omit<
  ApplicationPlanPriceInclusion,
  '__typename'
>;
