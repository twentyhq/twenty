import { isNonEmptyString } from '@sniptt/guards';
import { getAgentChatPreviewPlainText } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { i18n } from '../../shared/i18n';
import { stripOutlookContextBlock } from '../email/stripOutlookContextBlock';

// Same plain-text preview as Twenty's Inbox, minus the Outlook context of messages sent from the add-in
export const getInboxThreadPreview = (
  lastMessageText: string | null,
): string | null => {
  if (!isDefined(lastMessageText)) {
    return null;
  }

  const preview = getAgentChatPreviewPlainText({
    markdown: stripOutlookContextBlock(lastMessageText),
    assistantDisplayName: i18n._('Assistant'),
  })
    .replace(/\s+/g, ' ')
    .trim();

  return isNonEmptyString(preview) ? preview : null;
};
