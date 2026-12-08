import {
  ASK_QUESTION_TOOL_NAME,
  PROPOSE_TOOL_CALL_TOOL_NAME,
} from 'twenty-shared/ai';

import { closeOpenToolParts } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/close-open-tool-parts.util';
import { type AgentMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message-part.workspace-entity';

jest.mock(
  'src/engine/metadata-modules/ai/ai-history/utils/build-tool-call-status-condition.util',
  () => ({
    buildToolCallStatusCondition: (status: string) => ({
      toolCallStatus: status,
    }),
  }),
);

const PROPOSAL = {
  toolName: 'update_one_company',
  toolLabel: 'Update company',
  summary: 'Raise the headcount',
  template: 'generic',
  arguments: { id: 'company-id', employees: 25 },
};
const PROPOSE_INPUT = {
  toolName: 'update_one_company',
  arguments: { id: 'company-id', employees: 25 },
  summary: 'Raise the headcount',
};
const QUESTIONS = [
  {
    header: 'Plan',
    question: 'Which plan?',
    options: [{ label: 'Pro' }, { label: 'Team' }],
  },
];

const closeParts = async (
  parts: Partial<AgentMessagePartWorkspaceEntity>[],
) => {
  const messagePartRepository = {
    find: jest.fn().mockResolvedValue(parts),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
  };

  await closeOpenToolParts({
    messagePartRepository,
    messageId: 'message-id',
    workspaceId: 'workspace-id',
  });

  return messagePartRepository.update.mock.calls.map(([, where, values]) => ({
    where,
    toolOutput: values.toolOutput,
  }));
};

describe('closeOpenToolParts', () => {
  it('skips the calls still waiting on an answer', async () => {
    expect(
      await closeParts([
        {
          id: 'questions',
          toolName: ASK_QUESTION_TOOL_NAME,
          toolInput: QUESTIONS[0],
          toolOutput: { result: { status: 'pending', question: QUESTIONS[0] } },
        },
      ]),
    ).toEqual([
      {
        where: { id: 'questions', toolOutput: { toolCallStatus: 'pending' } },
        toolOutput: expect.objectContaining({
          result: expect.objectContaining({ status: 'skipped' }),
        }),
      },
    ]);
  });

  it('closes an approved call whose outcome was never recorded as interrupted', async () => {
    expect(
      await closeParts([
        {
          id: 'proposal',
          toolName: PROPOSE_TOOL_CALL_TOOL_NAME,
          toolInput: PROPOSE_INPUT,
          toolOutput: { result: { status: 'running', proposal: PROPOSAL } },
        },
      ]),
    ).toEqual([
      {
        where: { id: 'proposal', toolOutput: { toolCallStatus: 'running' } },
        toolOutput: expect.objectContaining({
          result: {
            status: 'failed',
            proposal: PROPOSAL,
            error:
              'Interrupted before its outcome was recorded. It may or may not have run.',
          },
        }),
      },
    ]);
  });

  it('closes a queued approval as not run, since its batch never ran, and keeps the rest of its output', async () => {
    const queuedAnswer = {
      output: { decision: 'approve' },
      workspaceMemberId: 'member-1',
    };

    expect(
      await closeParts([
        {
          id: 'queued',
          toolName: PROPOSE_TOOL_CALL_TOOL_NAME,
          toolInput: PROPOSE_INPUT,
          toolOutput: {
            result: { status: 'queued', proposal: PROPOSAL },
            queuedAnswer,
          },
        },
      ]),
    ).toEqual([
      {
        where: { id: 'queued', toolOutput: { toolCallStatus: 'queued' } },
        toolOutput: expect.objectContaining({
          result: { status: 'skipped', proposal: PROPOSAL },
          queuedAnswer,
        }),
      },
    ]);
  });

  it('leaves answered calls and other parts as they are', async () => {
    expect(
      await closeParts([
        {
          id: 'answered',
          toolName: PROPOSE_TOOL_CALL_TOOL_NAME,
          toolInput: PROPOSE_INPUT,
          toolOutput: { result: { status: 'approved', proposal: PROPOSAL } },
        },
        { id: 'text', toolName: null, toolInput: null, toolOutput: null },
      ]),
    ).toEqual([]);
  });
});
