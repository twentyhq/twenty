import { getWorkflowCodeFieldsLeafKind } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsLeafKind';
import { isDefined } from 'twenty-shared/utils';
import { type FunctionInput, type InputSchema } from 'twenty-shared/workflow';

export const getLogicFunctionActionConnectionInput = ({
  inputSchema,
  connectedAccountId,
}: {
  inputSchema: InputSchema | null | undefined;
  connectedAccountId: string | undefined;
}): FunctionInput => {
  if (!isDefined(connectedAccountId)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(inputSchema?.[0]?.properties ?? {})
      .filter(
        ([, property]) =>
          getWorkflowCodeFieldsLeafKind(property) === 'connection',
      )
      .map(([propertyName]) => [propertyName, connectedAccountId]),
  );
};
