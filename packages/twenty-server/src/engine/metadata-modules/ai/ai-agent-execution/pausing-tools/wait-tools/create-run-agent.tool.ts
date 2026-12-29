import { isNonEmptyString } from '@sniptt/guards';
import { z } from 'zod';

import { type AgentRunDelegation } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/agent-run-delegation.type';
import { type AgentWaitSlot } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/agent-wait-slot.type';
import { buildSecondWaitRefusalOutput } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/build-second-wait-refusal-output.util';
import { buildWaitPendingOutput } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/wait-tools/build-wait-pending-output.util';

const runAgentInputSchema = z.object({
  agentId: z
    .string()
    .describe('The id of the agent to run, from the list of agents.'),
  input: z
    .string()
    .min(1)
    .describe(
      'The task, with everything the agent needs to know: it sees nothing of this conversation.',
    ),
  thread: z
    .object({
      key: z
        .string()
        .min(1)
        .max(100)
        .describe(
          'A name of your choice for the conversation, such as "leads".',
        ),
    })
    .optional()
    .describe(
      'Omit for a new conversation. Give a key to follow up later: a call with the same agent and key continues that conversation, where the agent still has its earlier work.',
    ),
});

const describeAgent = ({
  id,
  label,
  description,
}: AgentRunDelegation['agents'][number]) =>
  `- ${id}: ${label}${isNonEmptyString(description) ? ` (${description})` : ''}`;

export const createRunAgentTool = ({
  waitSlot,
  delegation: { agents, startRun },
}: {
  waitSlot: AgentWaitSlot;
  delegation: AgentRunDelegation;
}) => ({
  description: [
    'Hand a task to another agent and pause until it has finished. It works with its own instructions and tools, never with more access than you have, and you continue with its result. Call it alone and last.',
    'Agents:',
    ...agents.map(describeAgent),
  ].join('\n'),
  inputSchema: runAgentInputSchema,
  execute: async ({
    agentId,
    input,
    thread,
  }: z.infer<typeof runAgentInputSchema>) => {
    if (waitSlot.isTaken) {
      return buildSecondWaitRefusalOutput();
    }

    if (!agents.some((agent) => agent.id === agentId)) {
      return {
        success: false,
        error: `No agent ${agentId} can be run from here. Use an id from the list of agents.`,
      };
    }

    try {
      const { runId, threadId } = await startRun({ agentId, input, thread });

      waitSlot.isTaken = true;

      return buildWaitPendingOutput({
        message: `Waiting for the agent to finish in conversation ${threadId}.`,
        wait: { type: 'RUN', runId },
      });
    } catch (error) {
      return {
        success: false,
        error: `The agent could not be started: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  },
});
