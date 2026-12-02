import { type ConditionalEvaluationNode } from '@/conditional-evaluation/common/types/ConditionalEvaluationNode';

export const buildCurrentRoleConditionalEvaluationNode = (
  roleUniversalIdentifier: string,
): ConditionalEvaluationNode => ({
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
  right: { type: 'LITERAL', value: roleUniversalIdentifier },
});
