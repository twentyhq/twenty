import { PUBLISH_FRONT_COMPONENT_TOOL_NAME } from 'twenty-shared/ai';

import { validateFrontComponentApprovalOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/validate-front-component-approval-or-throw.util';

const mcpDraft = { mcpApplicationId: 'client', checksum: 'current' };
const chatDraft = { threadId: 'thread', checksum: 'current' };
const chatApproval = {
  type: 'chat',
  threadId: 'thread',
  approvedToolName: PUBLISH_FRONT_COMPONENT_TOOL_NAME,
} as const;

describe('validateFrontComponentApprovalOrThrow', () => {
  it('accepts the current revision through its own approval flow', () => {
    expect(() =>
      validateFrontComponentApprovalOrThrow({
        draft: mcpDraft,
        approval: { type: 'mcpReview' },
        checksum: 'current',
      }),
    ).not.toThrow();
    expect(() =>
      validateFrontComponentApprovalOrThrow({
        draft: chatDraft,
        approval: chatApproval,
        checksum: 'current',
      }),
    ).not.toThrow();
  });

  it.each([
    { draft: chatDraft, approval: { type: 'mcpReview' } as const },
    { draft: mcpDraft, approval: chatApproval },
    { draft: chatDraft, approval: { ...chatApproval, threadId: 'other' } },
    {
      draft: chatDraft,
      approval: { ...chatApproval, approvedToolName: undefined },
    },
  ])('rejects approval outside the original flow %#', ({ draft, approval }) => {
    expect(() =>
      validateFrontComponentApprovalOrThrow({
        draft,
        approval,
        checksum: 'current',
      }),
    ).toThrow();
  });

  it.each([
    { ...mcpDraft, isSuperseded: true },
    { ...mcpDraft, checksum: 'different' },
  ])('rejects a stale MCP preview %#', (draft) => {
    expect(() =>
      validateFrontComponentApprovalOrThrow({
        draft,
        approval: { type: 'mcpReview' },
        checksum: 'current',
      }),
    ).toThrow();
  });
});
