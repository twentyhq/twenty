import { type PageLayoutTabManifest } from 'twenty-shared/application';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

export type WithConditionalAvailabilityTree<
  TManifest extends Pick<PageLayoutTabManifest, 'conditionalAvailability'>,
> = Omit<TManifest, 'conditionalAvailability'> & {
  conditionalAvailability?: ConditionalEvaluationNode;
};
