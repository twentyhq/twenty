import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsFormAiReply } from '@/settings-form-ai/types/SettingsFormAiReply';

const MARKDOWN_SYNTAX_PATTERN = /[*_`#>[\]]/g;
const WHITESPACE_PATTERN = /\s+/g;

export const getSettingsFormAiReplyPreview = (
  reply: Pick<SettingsFormAiReply, 'text' | 'error'>,
): string | null => {
  if (isNonEmptyString(reply.text)) {
    return reply.text
      .replace(MARKDOWN_SYNTAX_PATTERN, '')
      .replace(WHITESPACE_PATTERN, ' ')
      .trim();
  }

  return isDefined(reply.error) ? reply.error : null;
};
