import { hasGraphqlErrorMessage } from '@/app/deployment/has-graphql-error-message';
import { type LogicFunctionExecutionMode } from '@/app/deployment/types/logic-function-execution-mode.type';

export const withLogicFunctionExecutionMode = async <TResult>({
  logicFunctionExecutionMode,
  sync,
}: {
  logicFunctionExecutionMode: LogicFunctionExecutionMode;
  sync: (args: {
    logicFunctionExecutionMode?: LogicFunctionExecutionMode;
  }) => Promise<TResult>;
}): Promise<TResult> => {
  try {
    return await sync({ logicFunctionExecutionMode });
  } catch (error) {
    const isUnsupportedByServer = hasGraphqlErrorMessage({
      error,
      messagePrefix:
        'Unknown argument "logicFunctionExecutionMode" on field "Mutation.syncApplication".',
    });

    if (!isUnsupportedByServer) {
      throw error;
    }

    return sync({});
  }
};
