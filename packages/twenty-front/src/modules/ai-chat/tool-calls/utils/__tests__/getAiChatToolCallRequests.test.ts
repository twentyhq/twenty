import { type ExtendedUIMessagePart } from 'twenty-shared/ai';

import { getAiChatToolCallRequests } from '@/ai-chat/tool-calls/utils/getAiChatToolCallRequests';

const PROPOSAL = {
  toolName: 'update_one_company',
  toolLabel: 'Update Company',
  summary: 'Rename Acme',
  arguments: { id: 'company-1', name: 'Acme Corp' },
  template: 'recordUpdate',
};

const toolPart = ({
  toolCallId,
  status,
  toolName = 'propose_tool_call',
}: {
  toolCallId: string;
  status: string;
  toolName?: string;
}): ExtendedUIMessagePart => ({
  type: `tool-${toolName}`,
  toolCallId,
  state: 'output-available',
  input: {
    toolName: PROPOSAL.toolName,
    arguments: PROPOSAL.arguments,
    summary: PROPOSAL.summary,
  },
  output: { success: true, result: { status, proposal: PROPOSAL } },
});

const NEVER_PROPOSED_PART: ExtendedUIMessagePart = {
  type: 'tool-propose_tool_call',
  toolCallId: 'call-3',
  state: 'output-error',
  input: {},
  errorText: 'Invalid input',
};

const statusesOf = (parts: ExtendedUIMessagePart[]) =>
  getAiChatToolCallRequests(parts).map(({ toolCallId, status }) => ({
    toolCallId,
    status,
  }));

describe('getAiChatToolCallRequests', () => {
  it('lists the answered requests of a step beside its pending ones, in order', () => {
    expect(
      statusesOf([
        toolPart({ toolCallId: 'call-1', status: 'queued' }),
        toolPart({ toolCallId: 'call-2', status: 'pending' }),
        toolPart({ toolCallId: 'call-3', status: 'rejected' }),
      ]),
    ).toEqual([
      { toolCallId: 'call-1', status: 'answered' },
      { toolCallId: 'call-2', status: 'pending' },
      { toolCallId: 'call-3', status: 'answered' },
    ]);
  });

  it('lists nothing once no request of the step is pending', () => {
    expect(
      statusesOf([
        toolPart({ toolCallId: 'call-1', status: 'approved' }),
        toolPart({ toolCallId: 'call-2', status: 'rejected' }),
      ]),
    ).toEqual([]);
  });

  it('leaves out other tools and calls that were never proposed', () => {
    expect(
      statusesOf([
        toolPart({ toolCallId: 'call-1', status: 'pending' }),
        toolPart({
          toolCallId: 'call-2',
          status: 'done',
          toolName: 'find_companies',
        }),
        NEVER_PROPOSED_PART,
      ]),
    ).toEqual([{ toolCallId: 'call-1', status: 'pending' }]);
  });
});
