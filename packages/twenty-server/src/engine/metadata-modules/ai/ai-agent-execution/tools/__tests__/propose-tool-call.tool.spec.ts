import { type ProposedToolCall } from 'twenty-shared/ai';

import { MAX_PROPOSED_TOOL_CALLS_PER_STEP } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/max-proposed-tool-calls-per-step.constant';
import { createProposeToolCallTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/tools/propose-tool-call.tool';

const INPUT = {
  toolName: 'update_one_company',
  arguments: { id: 'company-1', name: 'Acme' },
  summary: 'Rename the company to Acme',
};

const PROPOSAL: ProposedToolCall = {
  ...INPUT,
  toolLabel: 'Update Company',
  template: 'generic',
};

const proposeTimes = ({
  tool,
  count,
}: {
  tool: ReturnType<typeof createProposeToolCallTool>;
  count: number;
}) => Promise.all(Array.from({ length: count }, () => tool.execute(INPUT)));

describe('createProposeToolCallTool', () => {
  it('does not propose a call past the cap of one step', async () => {
    const resolveProposal = jest.fn().mockResolvedValue({ proposal: PROPOSAL });
    const tool = createProposeToolCallTool({ resolveProposal });

    const outputs = await proposeTimes({
      tool,
      count: MAX_PROPOSED_TOOL_CALLS_PER_STEP + 1,
    });

    expect(resolveProposal).toHaveBeenCalledTimes(
      MAX_PROPOSED_TOOL_CALLS_PER_STEP,
    );
    expect(outputs.filter((output) => output.success)).toHaveLength(
      MAX_PROPOSED_TOOL_CALLS_PER_STEP,
    );
    expect(outputs[MAX_PROPOSED_TOOL_CALLS_PER_STEP]).toMatchObject({
      success: false,
      error: expect.stringContaining('Propose this one again'),
    });
  });

  it('does not count a call that could not be proposed', async () => {
    const resolveProposal = jest
      .fn()
      .mockResolvedValueOnce({ error: 'Unknown tool' })
      .mockRejectedValueOnce(new Error('Catalog unavailable'))
      .mockResolvedValue({ proposal: PROPOSAL });
    const tool = createProposeToolCallTool({ resolveProposal });

    await tool.execute(INPUT);
    await expect(tool.execute(INPUT)).rejects.toThrow('Catalog unavailable');

    const outputs = await proposeTimes({
      tool,
      count: MAX_PROPOSED_TOOL_CALLS_PER_STEP,
    });

    expect(outputs.every((output) => output.success)).toBe(true);
  });
});
