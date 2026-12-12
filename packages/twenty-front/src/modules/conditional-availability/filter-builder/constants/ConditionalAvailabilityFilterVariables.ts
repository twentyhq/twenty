import { type ConditionalEvaluationVariableName } from 'twenty-shared/conditional-evaluation';

export const CONDITIONAL_AVAILABILITY_FILTER_VARIABLES = [
  'currentRole',
  'currentWorkspaceMember',
  'device',
  'currentRecord',
] as const satisfies readonly ConditionalEvaluationVariableName<'pageLayoutWidget'>[];
