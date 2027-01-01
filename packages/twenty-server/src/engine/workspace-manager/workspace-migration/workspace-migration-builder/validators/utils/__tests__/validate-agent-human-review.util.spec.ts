import { validateAgentHumanReview } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-agent-human-review.util';

const MEMBER_ID = '20202020-0000-4000-8000-000000000001';

describe('validateAgentHumanReview', () => {
  it.each([
    ['no reviewer', null],
    [
      'a member',
      { reviewer: { type: 'WORKSPACE_MEMBER', workspaceMemberId: MEMBER_ID } },
    ],
    [
      'a channel and when to ask',
      {
        reviewer: { type: 'INBOX_CHANNEL', inboxChannelId: MEMBER_ID },
        instructions: 'Before emailing a customer',
      },
    ],
  ])('accepts %s', (_, humanReview) => {
    expect(validateAgentHumanReview(humanReview)).toEqual([]);
  });

  it.each([
    ['instructions without a reviewer', { instructions: 'Always' }],
    ['a member without an id', { reviewer: { type: 'WORKSPACE_MEMBER' } }],
    [
      'an unknown reviewer type',
      { reviewer: { type: 'ROLE', workspaceMemberId: MEMBER_ID } },
    ],
  ])('rejects %s', (_, humanReview) => {
    expect(validateAgentHumanReview(humanReview)).toHaveLength(1);
  });
});
