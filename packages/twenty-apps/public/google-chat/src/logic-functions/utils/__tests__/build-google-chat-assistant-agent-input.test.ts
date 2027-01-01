import { describe, expect, it } from 'vitest';

import { buildGoogleChatAssistantAgentInput } from 'src/logic-functions/utils/build-google-chat-assistant-agent-input';

describe('building the input of a Google Chat assistant run', () => {
  it('sends the question alone when no file is attached', () => {
    expect(
      buildGoogleChatAssistantAgentInput({
        requestText: 'Open deals?',
        attachments: [],
      }),
    ).toBe('Open deals?');
  });

  it('sends the files with the question', () => {
    const attachments = [{ fileId: 'file-1', filename: 'quote.pdf' }];

    expect(
      buildGoogleChatAssistantAgentInput({
        requestText: 'Summarize this',
        attachments,
      }),
    ).toEqual([{ role: 'user', content: 'Summarize this', attachments }]);
  });
});
