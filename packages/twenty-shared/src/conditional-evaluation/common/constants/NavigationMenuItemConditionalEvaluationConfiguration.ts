import { CONDITIONAL_EVALUATION_FUNCTIONS } from '@/conditional-evaluation/common/constants/ConditionalEvaluationFunctions';
import { type ConditionalEvaluationConfiguration } from '@/conditional-evaluation/common/types/ConditionalEvaluationConfiguration';
import { expressionComparisonOperatorSchema } from '@/expression/utils/expressionComparisonOperatorSchema';

export const NAVIGATION_MENU_ITEM_CONDITIONAL_EVALUATION_CONFIGURATION = {
  variables: {
    device: true,
    featureFlags: true,
    permissionFlags: true,
    currentRole: true,
    currentWorkspaceMember: true,
  },
  recordVariables: [],
  functions: CONDITIONAL_EVALUATION_FUNCTIONS,
  comparisonOperators: expressionComparisonOperatorSchema.options,
} as const satisfies ConditionalEvaluationConfiguration;
