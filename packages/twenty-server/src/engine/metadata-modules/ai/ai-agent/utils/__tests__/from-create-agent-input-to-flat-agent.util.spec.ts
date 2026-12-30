import { type AgentHumanReview } from 'twenty-shared/ai';

import {
  type FromCreateAgentInputToFlatAgentArgs,
  fromCreateAgentInputToFlatAgent,
} from 'src/engine/metadata-modules/ai/ai-agent/utils/from-create-agent-input-to-flat-agent.util';

const buildHumanReview = ({
  humanReview,
  creatorWorkspaceMemberId,
}: {
  humanReview?: AgentHumanReview | null;
  creatorWorkspaceMemberId: string | undefined;
}) =>
  fromCreateAgentInputToFlatAgent({
    createAgentInput: {
      label: 'Lead qualifier',
      prompt: 'Qualify leads',
      modelId: 'model-id',
      humanReview,
    } as FromCreateAgentInputToFlatAgentArgs['createAgentInput'],
    workspaceId: 'workspace-id',
    userWorkspaceId: undefined,
    creatorWorkspaceMemberId,
    flatApplication: {
      id: 'application-id',
      universalIdentifier: 'application-universal-identifier',
    } as FromCreateAgentInputToFlatAgentArgs['flatApplication'],
    flatRoleMaps: {} as FromCreateAgentInputToFlatAgentArgs['flatRoleMaps'],
  }).flatAgentToCreate.humanReview;

describe('fromCreateAgentInputToFlatAgent', () => {
  it('has the agent ask the member who creates it by default', () => {
    expect(buildHumanReview({ creatorWorkspaceMemberId: 'member-id' })).toEqual(
      {
        reviewer: { type: 'WORKSPACE_MEMBER', workspaceMemberId: 'member-id' },
      },
    );
  });

  it('gives no reviewer to an agent that no member creates', () => {
    expect(
      buildHumanReview({ creatorWorkspaceMemberId: undefined }),
    ).toBeNull();
  });

  it('keeps an agent created without a reviewer as is', () => {
    expect(
      buildHumanReview({
        humanReview: null,
        creatorWorkspaceMemberId: 'member-id',
      }),
    ).toBeNull();
  });

  it('keeps the reviewer it is given', () => {
    const humanReview: AgentHumanReview = {
      reviewer: { type: 'INBOX_CHANNEL', inboxChannelId: 'channel-id' },
      instructions: 'Before emailing a customer',
    };

    expect(
      buildHumanReview({ humanReview, creatorWorkspaceMemberId: 'member-id' }),
    ).toEqual(humanReview);
  });
});
