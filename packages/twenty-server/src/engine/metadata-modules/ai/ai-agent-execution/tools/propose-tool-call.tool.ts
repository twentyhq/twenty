import { type ProposeToolCallToolInput } from 'twenty-shared/ai';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { MAX_PROPOSED_TOOL_CALLS_PER_STEP } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/max-proposed-tool-calls-per-step.constant';
import {
  buildProposeToolCallPendingOutput,
  proposeToolCallInputSchema,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/propose-tool-call.pausing-tool';
import { type ProposedToolCallResolution } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/proposed-tool-call-resolution.type';

export const createProposeToolCallTool = ({
  resolveProposal,
}: {
  resolveProposal: (
    input: ProposeToolCallToolInput,
  ) => Promise<ProposedToolCallResolution>;
}) => {
  let proposedToolCallCount = 0;

  return {
    description:
      'Propose a tool call for a person to approve before it runs, instead of calling the tool yourself. ' +
      'Most calls need no approval: use this only when the action is hard to undo or reaches people outside ' +
      'the workspace, when you are unsure it matches what the person wants, or when your instructions ask ' +
      'for approval. Never use it for reads. The conversation pauses until the person approves it, possibly ' +
      'after editing the arguments, or rejects it. If they send a new message instead, the call is cancelled ' +
      'and not run. You then get the tool result or their decision. When a request needs several calls approved, ' +
      `propose them all at once as parallel calls in the same step, up to ${MAX_PROPOSED_TOOL_CALLS_PER_STEP}, never one after another: they are ` +
      'reviewed as one batch, and none runs until every one is answered. The person still approves or rejects ' +
      'each call on its own, so batch them even when asked to approve each change. To have an email reviewed before it goes out, propose ' +
      'send_email or draft_email with the arguments you would send it with: the person can edit it, ' +
      'send it, save it as a draft or discard it.',
    inputSchema: proposeToolCallInputSchema,
    execute: async (
      input: ProposeToolCallToolInput,
    ): Promise<
      ReturnType<typeof buildProposeToolCallPendingOutput> | ToolOutput
    > => {
      if (proposedToolCallCount >= MAX_PROPOSED_TOOL_CALLS_PER_STEP) {
        return {
          success: false,
          message: 'The tool call could not be proposed',
          error: `At most ${MAX_PROPOSED_TOOL_CALLS_PER_STEP} calls can be proposed at once. Propose this one again once the person has answered the others.`,
        };
      }

      proposedToolCallCount += 1;

      const resolution = await resolveProposal(input).catch((error) => {
        proposedToolCallCount -= 1;

        throw error;
      });

      if ('error' in resolution) {
        proposedToolCallCount -= 1;

        return {
          success: false,
          message: 'The tool call could not be proposed',
          error: resolution.error,
        };
      }

      return buildProposeToolCallPendingOutput(resolution.proposal);
    },
  };
};
