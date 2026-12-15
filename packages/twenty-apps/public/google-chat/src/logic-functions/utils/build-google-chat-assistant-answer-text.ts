import { isNonEmptyString } from '@sniptt/guards';

import { GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_NAME_SINGULAR } from 'src/constants/google-chat-assistant-request-object-name-singular';
import { GOOGLE_CHAT_MESSAGE_MAX_LENGTH } from 'src/logic-functions/constants/google-chat-message-max-length';

const CODE_FENCE = '```';
const CLOSING_FENCE = `\n${CODE_FENCE}`;
const SHORTENED_NOTICE = 'Shortened to fit Google Chat.';

const hasOpenCodeFence = (text: string): boolean =>
  text.split(CODE_FENCE).length % 2 === 0;

const buildTruncationNotice = (requestUrl: string | undefined): string =>
  isNonEmptyString(requestUrl)
    ? `\n\n_${SHORTENED_NOTICE} [Read the full answer in Twenty](${requestUrl})_`
    : `\n\n${SHORTENED_NOTICE} The full answer is on this request in Twenty.`;

export const buildGoogleChatAssistantAnswerText = ({
  responseText,
  requestId,
  workspaceBaseUrl,
}: {
  responseText: string;
  requestId: string;
  workspaceBaseUrl: string | undefined;
}): string => {
  const characters = [...responseText];
  const maxLength = GOOGLE_CHAT_MESSAGE_MAX_LENGTH;

  if (characters.length <= maxLength) {
    return responseText;
  }

  const requestUrl = isNonEmptyString(workspaceBaseUrl)
    ? `${workspaceBaseUrl}/object/${GOOGLE_CHAT_ASSISTANT_REQUEST_OBJECT_NAME_SINGULAR}/${requestId}`
    : undefined;
  const notice = buildTruncationNotice(requestUrl);
  const head = characters
    .slice(0, maxLength - notice.length - CLOSING_FENCE.length)
    .join('');
  const lastLineBreakIndex = head.lastIndexOf('\n');
  const keptText =
    lastLineBreakIndex > head.length / 2
      ? head.slice(0, lastLineBreakIndex)
      : head;

  const closingFence = hasOpenCodeFence(keptText) ? CLOSING_FENCE : '';

  return `${keptText}${closingFence}${notice}`;
};
