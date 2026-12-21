import { describe, expect, it } from 'vitest';

import { GOOGLE_CHAT_MESSAGE_MAX_LENGTH } from 'src/logic-functions/constants/google-chat-message-max-length';
import { buildGoogleChatAssistantAnswerText } from 'src/logic-functions/utils/build-google-chat-assistant-answer-text';

const REQUEST_ID = '4a4dfb0b-6ec1-4d3c-9f0a-2f3f6a3f1c11';
const WORKSPACE_BASE_URL = 'https://acme.twenty.com';

describe('building the answer sent to Google Chat', () => {
  it('sends an answer that fits as it is', () => {
    expect(
      buildGoogleChatAssistantAnswerText({
        responseText: 'You have 3 open deals.',
        requestId: REQUEST_ID,
        workspaceBaseUrl: WORKSPACE_BASE_URL,
      }),
    ).toBe('You have 3 open deals.');
  });

  it('shortens a long answer and links to the full one in Twenty', () => {
    const answerText = buildGoogleChatAssistantAnswerText({
      responseText: 'deal '.repeat(GOOGLE_CHAT_MESSAGE_MAX_LENGTH),
      requestId: REQUEST_ID,
      workspaceBaseUrl: WORKSPACE_BASE_URL,
    });

    expect(answerText.length).toBeLessThanOrEqual(
      GOOGLE_CHAT_MESSAGE_MAX_LENGTH,
    );
    expect(answerText).toContain('Shortened to fit Google Chat.');
    expect(answerText).toContain(
      `[Read the full answer in Twenty](${WORKSPACE_BASE_URL}/object/googleChatAssistantRequest/${REQUEST_ID})`,
    );
  });

  it('says where the full answer is when the workspace URL is unknown', () => {
    const answerText = buildGoogleChatAssistantAnswerText({
      responseText: 'deal '.repeat(GOOGLE_CHAT_MESSAGE_MAX_LENGTH),
      requestId: REQUEST_ID,
      workspaceBaseUrl: undefined,
    });

    expect(answerText.length).toBeLessThanOrEqual(
      GOOGLE_CHAT_MESSAGE_MAX_LENGTH,
    );
    expect(answerText).toContain(
      'The full answer is on this request in Twenty.',
    );
    expect(answerText).not.toContain('](');
  });

  it('cuts at a line break when one is close to the limit', () => {
    const line = `${'a'.repeat(99)}\n`;
    const answerText = buildGoogleChatAssistantAnswerText({
      responseText: line.repeat(100),
      requestId: REQUEST_ID,
      workspaceBaseUrl: undefined,
    });
    const [keptText] = answerText.split('\n\nShortened');

    expect(keptText.endsWith('a'.repeat(99))).toBe(true);
    expect(keptText.split('\n').every((kept) => kept.length === 99)).toBe(true);
  });

  it('closes a code block that the cut left open', () => {
    const answerText = buildGoogleChatAssistantAnswerText({
      responseText: `Here is the export:\n\`\`\`\n${'row\n'.repeat(GOOGLE_CHAT_MESSAGE_MAX_LENGTH)}\`\`\``,
      requestId: REQUEST_ID,
      workspaceBaseUrl: undefined,
    });

    expect(answerText.split('```').length % 2).toBe(1);
    expect(answerText.length).toBeLessThanOrEqual(
      GOOGLE_CHAT_MESSAGE_MAX_LENGTH,
    );
  });
});
