import * as Sentry from '@sentry/node';

export const tagAiChatExecutionScope = ({
  functionId,
  modelId,
}: {
  functionId: string;
  modelId: string;
}) => {
  Sentry.getCurrentScope().setTags({ chatKind: functionId, modelId });
};
