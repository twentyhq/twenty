import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type PageLayoutWidgetConditionalDisplay } from 'twenty-shared/types';

export type PageLayoutWidgetVisibilitySource = {
  conditionalAvailability?: ConditionalEvaluationNode | null;
  conditionalAvailabilityExpression?: string | null;
  conditionalDisplay?: PageLayoutWidgetConditionalDisplay | null;
};
