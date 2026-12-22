import { isNonEmptyArray } from '@sniptt/guards';
import { type RunAgentInput } from 'twenty-sdk/logic-function';

import { type GoogleChatImportedAttachments } from 'src/logic-functions/types/google-chat-imported-attachments.type';

export const buildGoogleChatAssistantAgentInput = ({
  requestText,
  attachments,
}: {
  requestText: string;
  attachments: GoogleChatImportedAttachments['attachments'];
}): NonNullable<RunAgentInput['input']> => {
  if (!isNonEmptyArray(attachments)) {
    return requestText;
  }

  return [{ role: 'user', content: requestText, attachments }];
};
