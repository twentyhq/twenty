import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME } from '@/constants/ExpressionCurrentWorkspaceMemberVariableName';
import { isExpressionReservedName } from '@/utils/expression/isExpressionReservedName';

export const isFormulaReservedName = ({
  name,
  isMember,
}: {
  name: string;
  isMember: boolean;
}): boolean =>
  isExpressionReservedName({ name, isMember }) ||
  (!isMember && name === EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME);
