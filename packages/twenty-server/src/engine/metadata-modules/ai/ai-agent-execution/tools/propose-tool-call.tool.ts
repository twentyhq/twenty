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
      'Request approval before a destructive, hard-to-undo or externally visible action, or when required by policy. ' +
      'Resolve ambiguous targets first. Explain exactly what will change, who or what is affected and any ' +
      'consequences for related records. Never use it for reads. The conversation pauses until the person approves it, possibly ' +
      'after editing the arguments, or rejects it. If they send a new message instead, the call is cancelled ' +
      'and not run. You then get the tool result or their decision. When a request needs several calls approved, ' +
      `propose independent calls together in the same step, up to ${MAX_PROPOSED_TOOL_CALLS_PER_STEP}. ` +
      'Each is decided separately and none runs until all are answered. To have an email reviewed before it goes out, propose ' +
      'send_email or draft_email with the intended arguments. The person can edit it, ' +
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
