/** @jest-environment node */
import { isEmptyAgentChatMessageParts } from '@/ai/utils/is-empty-agent-chat-message-parts.util';

describe('isEmptyAgentChatMessageParts', () => {
  it('accepts a turn that ended on an empty text', () => {
    expect(
      isEmptyAgentChatMessageParts([
        { type: 'step-start' },
        { type: 'text', text: '' },
      ]),
    ).toBe(true);
  });

  it('accepts a turn that only thought', () => {
    expect(
      isEmptyAgentChatMessageParts([
        { type: 'step-start' },
        { type: 'reasoning', text: '' },
      ]),
    ).toBe(true);
  });

  it('rejects a turn that wrote a reply', () => {
    expect(
      isEmptyAgentChatMessageParts([
        { type: 'step-start' },
        { type: 'text', text: 'Noted.' },
      ]),
    ).toBe(false);
  });

  it('rejects a turn that ran a tool', () => {
    expect(
      isEmptyAgentChatMessageParts([
        {
          type: 'tool-create_company',
          toolCallId: 'create-company-call',
          state: 'output-available',
          input: {},
          output: { success: true },
        },
      ]),
    ).toBe(false);
  });
});
