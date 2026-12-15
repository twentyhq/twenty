import { describe, expect, it } from 'vitest';

import { GOOGLE_CHAT_ASSISTANT_DEADLINE_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-deadline-failure-text';
import { GOOGLE_CHAT_ASSISTANT_EMPTY_RESPONSE_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-empty-response-failure-text';
import { GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT } from 'src/logic-functions/constants/google-chat-assistant-failure-text';
import { GoogleChatAssistantDeadlineError } from 'src/logic-functions/types/google-chat-assistant-deadline-error';
import { GoogleChatAssistantEmptyResponseError } from 'src/logic-functions/types/google-chat-assistant-empty-response-error';
import { getGoogleChatAssistantFailureText } from 'src/logic-functions/utils/get-google-chat-assistant-failure-text';

describe('choosing the message shown when the assistant fails', () => {
  it('tells the user the assistant ran out of time', () => {
    expect(
      getGoogleChatAssistantFailureText(
        new GoogleChatAssistantDeadlineError('too slow'),
      ),
    ).toBe(GOOGLE_CHAT_ASSISTANT_DEADLINE_FAILURE_TEXT);
  });

  it('tells the user the assistant had no answer', () => {
    expect(
      getGoogleChatAssistantFailureText(
        new GoogleChatAssistantEmptyResponseError('empty'),
      ),
    ).toBe(GOOGLE_CHAT_ASSISTANT_EMPTY_RESPONSE_FAILURE_TEXT);
  });

  it.each([new Error('boom'), 'boom', undefined])(
    'falls back to the general message for %j',
    (error) => {
      expect(getGoogleChatAssistantFailureText(error)).toBe(
        GOOGLE_CHAT_ASSISTANT_FAILURE_TEXT,
      );
    },
  );
});
