import { isNonEmptyString } from '@sniptt/guards';
import { getPlainTextFromMarkdown } from 'twenty-shared/markdown';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsFormAiReply } from '@/settings-form-ai/types/SettingsFormAiReply';

export const getSettingsFormAiReplyPreview = (
  reply: Pick<SettingsFormAiReply, 'text' | 'error'>,
): string | null => {
  if (isNonEmptyString(reply.text)) {
    return getPlainTextFromMarkdown(reply.text);
  }

  return isDefined(reply.error) ? reply.error : null;
};
