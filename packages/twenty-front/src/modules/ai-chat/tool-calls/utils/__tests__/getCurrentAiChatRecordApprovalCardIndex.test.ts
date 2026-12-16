import { getCurrentAiChatRecordApprovalCardIndex } from '@/ai-chat/tool-calls/utils/getCurrentAiChatRecordApprovalCardIndex';

const PERSON_TOOL_CALL_IDS = ['person-1', 'person-2'];
const COMPANY_TOOL_CALL_IDS = ['company-1', 'company-2'];
const TASK_TOOL_CALL_IDS = ['task-1'];
const BATCH_TOOL_CALL_IDS = [
  ...PERSON_TOOL_CALL_IDS,
  ...COMPANY_TOOL_CALL_IDS,
  ...TASK_TOOL_CALL_IDS,
];

describe('getCurrentAiChatRecordApprovalCardIndex', () => {
  it('opens on the first card when no card was picked', () => {
    expect(
      getCurrentAiChatRecordApprovalCardIndex({
        selection: { index: 0, pendingToolCallIdsWhenPicked: [] },
        pendingToolCallIds: BATCH_TOOL_CALL_IDS,
        cardCount: 3,
      }),
    ).toBe(0);
  });

  it('stays on the picked card while its records are being answered', () => {
    expect(
      getCurrentAiChatRecordApprovalCardIndex({
        selection: {
          index: 1,
          pendingToolCallIdsWhenPicked: BATCH_TOOL_CALL_IDS,
        },
        pendingToolCallIds: [
          ...PERSON_TOOL_CALL_IDS,
          'company-2',
          ...TASK_TOOL_CALL_IDS,
        ],
        cardCount: 3,
      }),
    ).toBe(1);
  });

  it('shows the card that takes the place of the picked one once it is answered', () => {
    expect(
      getCurrentAiChatRecordApprovalCardIndex({
        selection: {
          index: 1,
          pendingToolCallIdsWhenPicked: BATCH_TOOL_CALL_IDS,
        },
        pendingToolCallIds: [...PERSON_TOOL_CALL_IDS, ...TASK_TOOL_CALL_IDS],
        cardCount: 2,
      }),
    ).toBe(1);
  });

  it('falls back to the last card once the picked last card is answered', () => {
    expect(
      getCurrentAiChatRecordApprovalCardIndex({
        selection: {
          index: 2,
          pendingToolCallIdsWhenPicked: BATCH_TOOL_CALL_IDS,
        },
        pendingToolCallIds: [...PERSON_TOOL_CALL_IDS, ...COMPANY_TOOL_CALL_IDS],
        cardCount: 2,
      }),
    ).toBe(1);
  });

  it('opens a later batch on its first card', () => {
    expect(
      getCurrentAiChatRecordApprovalCardIndex({
        selection: {
          index: 2,
          pendingToolCallIdsWhenPicked: BATCH_TOOL_CALL_IDS,
        },
        pendingToolCallIds: ['note-1', 'opportunity-1', 'opportunity-2'],
        cardCount: 2,
      }),
    ).toBe(0);
  });
});
