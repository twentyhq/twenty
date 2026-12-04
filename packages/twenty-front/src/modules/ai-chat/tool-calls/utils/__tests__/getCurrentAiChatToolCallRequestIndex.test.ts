import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { getCurrentAiChatToolCallRequestIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatToolCallRequestIndex';

const buildRequests = (statuses: AiChatToolCallRequest['status'][]) =>
  statuses.map((status, index) => ({ status, toolCallId: `call-${index}` }));

describe('getCurrentAiChatToolCallRequestIndex', () => {
  it('starts on the first pending request', () => {
    expect(
      getCurrentAiChatToolCallRequestIndex({
        toolCallRequests: buildRequests(['answered', 'pending', 'pending']),
        selectedToolCallId: null,
        isSelectedRequestAnsweredWhenPicked: false,
      }),
    ).toBe(1);
  });

  it('stays on a pending request that was picked', () => {
    expect(
      getCurrentAiChatToolCallRequestIndex({
        toolCallRequests: buildRequests(['pending', 'pending', 'pending']),
        selectedToolCallId: 'call-2',
        isSelectedRequestAnsweredWhenPicked: false,
      }),
    ).toBe(2);
  });

  it('stays on an answered request that was picked to review', () => {
    expect(
      getCurrentAiChatToolCallRequestIndex({
        toolCallRequests: buildRequests(['answered', 'pending']),
        selectedToolCallId: 'call-0',
        isSelectedRequestAnsweredWhenPicked: true,
      }),
    ).toBe(0);
  });

  it('moves on to the next pending request once the picked one is answered', () => {
    expect(
      getCurrentAiChatToolCallRequestIndex({
        toolCallRequests: buildRequests([
          'pending',
          'answered',
          'answered',
          'pending',
        ]),
        selectedToolCallId: 'call-1',
        isSelectedRequestAnsweredWhenPicked: false,
      }),
    ).toBe(3);
  });

  it('goes back to the first pending request when none is left after the answered one', () => {
    expect(
      getCurrentAiChatToolCallRequestIndex({
        toolCallRequests: buildRequests(['pending', 'answered']),
        selectedToolCallId: 'call-1',
        isSelectedRequestAnsweredWhenPicked: false,
      }),
    ).toBe(0);
  });
});
