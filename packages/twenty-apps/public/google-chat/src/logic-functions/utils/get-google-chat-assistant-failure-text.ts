import { GOOGLE_CHAT_ASSISTANT_DEADLINE_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-deadline-failure-text';
import { GOOGLE_CHAT_ASSISTANT_EMPTY_RESPONSE_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-empty-response-failure-text';
import { GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-failure-text';
import { GOOGLE_CHAT_ASSISTANT_STOPPED_TEXT } from 'src/logic-functions/constants/google-chat-assistant-stopped-text';
import { GoogleChatAssistantDeadlineError } from 'src/logic-functions/types/google-chat-assistant-deadline-error';
import { GoogleChatAssistantEmptyResponseError } from 'src/logic-functions/types/google-chat-assistant-empty-response-error';

import { GoogleChatAssistantStoppedError } from 'src/logic-functions/types/google-chat-assistant-stopped-error';

export const getGoogleChatAssistantFailureText = (error: unknown): string => {
  if (error instanceof GoogleChatAssistantDeadlineError) {
    return GOOGLE_CHAT_ASSISTANT_DEADLINE_FAILURE_TEXT;
  }

  if (error instanceof GoogleChatAssistantEmptyResponseError) {
    return GOOGLE_CHAT_ASSISTANT_EMPTY_RESPONSE_FAILURE_TEXT;
  }

  if (error instanceof GoogleChatAssistantStoppedError) {
    return GOOGLE_CHAT_ASSISTANT_STOPPED_TEXT;
  }

  return GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT;
};
