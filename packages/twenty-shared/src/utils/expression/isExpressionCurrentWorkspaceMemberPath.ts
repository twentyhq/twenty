import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME } from '@/constants/ExpressionCurrentWorkspaceMemberVariableName';

export const isExpressionCurrentWorkspaceMemberPath = (path: string): boolean =>
  path === EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME ||
  path.startsWith(`${EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME}.`);
