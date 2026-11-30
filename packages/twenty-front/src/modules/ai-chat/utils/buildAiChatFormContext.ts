import { isDefined } from 'twenty-shared/utils';

import {
  type AiChatFormContext,
  type AiChatFormContextField,
} from '@/ai-chat/types/AiChatFormContext';

export const buildAiChatFormContext = ({
  label,
  fields,
  lastFocusedFieldName,
}: {
  label: string;
  fields: AiChatFormContextField[];
  lastFocusedFieldName: string | undefined;
}): AiChatFormContext | null => {
  const hasLastFocusedField = fields.some(
    ({ name }) => name === lastFocusedFieldName,
  );

  if (!hasLastFocusedField && !fields.some(({ isChanged }) => isChanged)) {
    return null;
  }

  return {
    label,
    fields,
    ...(hasLastFocusedField && isDefined(lastFocusedFieldName)
      ? { lastFocusedFieldName }
      : {}),
  };
};
