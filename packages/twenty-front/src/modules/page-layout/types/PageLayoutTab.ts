import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type PageLayoutTab as PageLayoutTabGenerated } from '~/generated-metadata/graphql';

export type PageLayoutTab = Omit<
  PageLayoutTabGenerated,
  'widgets' | 'conditionalAvailability'
> & {
  widgets: PageLayoutWidget[];
  conditionalAvailability?: ConditionalEvaluationNode | null;
};
