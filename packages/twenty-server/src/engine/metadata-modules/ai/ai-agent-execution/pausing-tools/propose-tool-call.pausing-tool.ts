import { isNonEmptyString } from '@sniptt/guards';
import isEqual from 'lodash.isequal';
import {
  buildFallbackProposedToolCall,
  isFrontComponentProposedToolCall,
  proposedToolCallSchema,
  type ProposeToolCallToolInput,
  type ProposeToolCallToolResult,
  type ProposedToolCall,
  type ToolCallApprovalResponse,
} from 'twenty-shared/ai';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { resolveToolNameAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name-alias.util';
import { EmailToolInputZodSchema } from 'src/engine/core-modules/tool/tools/email-tool/email-tool.schema';
import { type ResolvedToolCallProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/proposed-tool-call-resolution.type';
import {
  readRecordMutationScope,
  recordMutationScopeSchema,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/read-record-mutation-scope.util';
import { definePausingTool } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/define-pausing-tool.util';
import { readRecordFieldValues } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/read-record-field-values.util';
import { recheckApplicationProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/recheck-application-proposal.util';

export const proposeToolCallInputSchema = z.object({
  toolName: z
    .string()
    .trim()
    .min(1)
    .describe(
      'The name of the tool to run once approved, as you would call it yourself.',
    ),
  arguments: z
    .record(z.string(), z.unknown())
    .describe(
      "The tool's arguments, matching its input schema. Call learn_tools first if you have not seen the schema.",
    ),
  summary: z
    .string()
    .trim()
    .min(1)
    .describe(
      'One sentence on what the call does and why, shown to the person deciding (e.g. "Raise the Acme renewal to 120k based on the signed quote").',
    ),
});

export const buildProposeToolCallPendingOutput = (
  proposal: ProposedToolCall,
): {
  success: true;
  message: string;
  result: ProposeToolCallToolResult;
} => ({
  success: true,
  message: 'Tool call proposed to the user; awaiting their decision.',
  result: { status: 'pending', proposal },
});

// the person may run the proposed tool or one of the alternatives it offers, and an update
// may only change the fields it proposed, since only those were snapshotted to detect a conflict
const buildToolCallApprovalResponseSchema = (
  proposal: ResolvedToolCallProposal,
): z.ZodType<ToolCallApprovalResponse> => {
  const allowedToolNames = new Set([
    proposal.toolName,
    ...(proposal.alternativeToolNames ?? []),
  ]);
  const proposedArgumentNames = new Set(Object.keys(proposal.arguments));

  const responseSchema = z.discriminatedUnion('decision', [
    z.object({
      decision: z.literal('approve'),
      toolName: z
        .string()
        .refine((toolName) => allowedToolNames.has(toolName), {
          message:
            'This call can only run the proposed tool or one of its alternatives.',
        })
        .optional(),
      arguments: z.record(z.string(), z.unknown()).optional(),
      feedback: z.string().optional(),
    }),
    z.object({
      decision: z.literal('reject'),
      feedback: z.string().optional(),
    }),
  ]);

  return responseSchema.superRefine((response, context) => {
    if (
      response.decision === 'approve' &&
      (proposal.template === 'recordDelete' ||
        isDefined(proposal.recordScope)) &&
      ((isDefined(response.arguments) &&
        !isEqual(response.arguments, proposal.arguments)) ||
        (isDefined(response.toolName) &&
          response.toolName !== proposal.toolName))
    ) {
      context.addIssue({
        code: 'custom',
        message:
          'A deletion or merge must match the reviewed call. Propose changes separately.',
      });
    }

    if (
      proposal.template === 'recordUpdate' &&
      response.decision === 'approve' &&
      Object.keys(response.arguments ?? {}).some(
        (argumentName) => !proposedArgumentNames.has(argumentName),
      )
    ) {
      context.addIssue({
        code: 'custom',
        message: 'An approved update can only change the fields it proposed.',
      });
    }
  });
};

const resolvedProposalSchema = proposedToolCallSchema.and(
  z.object({ recordScope: recordMutationScopeSchema.optional() }),
);

// a call whose resolved proposal cannot be read can still be shown, rejected or skipped as a
// generic one, but never run: its record, snapshot and allowed edits are gone
const readProposal = (
  input: ProposeToolCallToolInput,
  pendingToolOutput: unknown,
): { proposal: ResolvedToolCallProposal; isReadable: boolean } => {
  const parsedProposal = resolvedProposalSchema.safeParse(
    isPlainObject(pendingToolOutput) && isPlainObject(pendingToolOutput.result)
      ? pendingToolOutput.result.proposal
      : undefined,
  );

  return parsedProposal.success
    ? { proposal: parsedProposal.data, isReadable: true }
    : {
        proposal: buildFallbackProposedToolCall(input),
        isReadable: false,
      };
};

// the record and the sending account are fixed when proposed, since no card lets the person
// change them, so an edit cannot retarget the call
const buildApprovedArguments = (
  proposal: ProposedToolCall,
  editedArguments: Record<string, unknown> | undefined,
): Record<string, unknown> => {
  if (
    isFrontComponentProposedToolCall(proposal) ||
    proposal.template === 'application'
  ) {
    return proposal.arguments;
  }

  const toolArguments = editedArguments ?? proposal.arguments;

  if ('recordId' in proposal) {
    return { ...toolArguments, id: proposal.recordId };
  }

  if (proposal.template === 'email') {
    const { connectedAccountId: _editedAccountId, ...emailArguments } =
      toolArguments;
    const { connectedAccountId } = proposal.arguments;

    return isDefined(connectedAccountId)
      ? { ...emailArguments, connectedAccountId }
      : emailArguments;
  }

  return toolArguments;
};

const buildApprovedProposal = (
  proposal: ProposedToolCall,
  output: Extract<ToolCallApprovalResponse, { decision: 'approve' }>,
): ProposedToolCall => ({
  ...proposal,
  toolName: output.toolName ?? proposal.toolName,
  arguments: buildApprovedArguments(proposal, output.arguments),
});

const buildApprovalAnswerText = (
  proposal: ProposedToolCall,
  approvedToolName: string,
  feedback: string | undefined,
): string => {
  const approval =
    approvedToolName === proposal.toolName
      ? `Approve "${proposal.summary}"`
      : `Approve "${proposal.summary}", running ${approvedToolName} instead`;

  return isNonEmptyString(feedback)
    ? `${approval}: ${feedback}`
    : `${approval}.`;
};

export const PROPOSE_TOOL_CALL_PAUSING_TOOL = definePausingTool<
  ProposeToolCallToolInput,
  ToolCallApprovalResponse
>({
  inputSchema: proposeToolCallInputSchema,
  outputSchema: (input, pendingToolOutput) =>
    buildToolCallApprovalResponseSchema(
      readProposal(input, pendingToolOutput).proposal,
    ),
  complete: async ({ output, input, pendingToolOutput, context }) => {
    const { proposal, isReadable } = readProposal(input, pendingToolOutput);
    const feedback = output.feedback?.trim();
    const hasFeedback = isNonEmptyString(feedback);

    if (output.decision === 'reject') {
      return {
        toolResult: {
          success: true,
          message: hasFeedback
            ? `The user rejected the call with this feedback: ${feedback}`
            : 'The user rejected the call. Do not run it.',
          result: {
            status: 'rejected',
            proposal,
            ...(hasFeedback ? { feedback } : {}),
          } satisfies ProposeToolCallToolResult,
        },
        answerText: hasFeedback
          ? `Reject "${proposal.summary}": ${feedback}`
          : `Reject "${proposal.summary}".`,
      };
    }

    const approvedToolName = isReadable
      ? (output.toolName ?? proposal.toolName)
      : proposal.toolName;
    const answerText = buildApprovalAnswerText(
      proposal,
      approvedToolName,
      feedback,
    );

    // feedback given with an approval steers what the agent does next, so it travels with every outcome
    const buildApprovalCompletion = ({
      success,
      message,
      result,
      warnings,
    }: {
      success: boolean;
      message: string;
      result: Omit<ProposeToolCallToolResult, 'feedback'>;
      warnings?: string[];
    }) => ({
      toolResult: {
        success,
        ...(isDefined(warnings) ? { warnings } : {}),
        message: hasFeedback
          ? `${message} The user added: ${feedback}`
          : message,
        result: {
          ...result,
          ...(hasFeedback ? { feedback } : {}),
        } satisfies ProposeToolCallToolResult,
      },
      answerText,
    });

    if (!isReadable) {
      return buildApprovalCompletion({
        success: false,
        message:
          'The user approved the call, but its proposal could not be read back, so nothing was run. Propose it again if it is still needed.',
        result: {
          status: 'failed',
          proposal,
          error:
            'The proposed call could not be read back, so nothing was run.',
        },
      });
    }

    const approvedProposal = buildApprovedProposal(proposal, output);

    // approved calls skip the tool's input validation, and an edit can drop the body
    const parsedEmailArguments =
      approvedProposal.template === 'email'
        ? EmailToolInputZodSchema.safeParse(approvedProposal.arguments)
        : null;

    if (isDefined(parsedEmailArguments) && !parsedEmailArguments.success) {
      return buildApprovalCompletion({
        success: false,
        message: `The user approved the email, but its arguments are invalid, so nothing was run: ${z.prettifyError(parsedEmailArguments.error)}. Propose it again if it is still needed.`,
        result: {
          status: 'failed',
          proposal: approvedProposal,
          error: 'The approved email is invalid, so nothing was run.',
        },
      });
    }

    // the call was claimed as running before this, so it must end with an outcome rather than a throw
    try {
      let approvedRecordIds: string[] | undefined;

      if (isDefined(proposal.recordScope)) {
        const latest = await readRecordMutationScope({
          toolName: proposal.toolName,
          operation: proposal.recordScope.operation,
          args: proposal.arguments,
          executeTool: context.executeTool,
        });

        if ('error' in latest || !isEqual(latest.scope, proposal.recordScope)) {
          return buildApprovalCompletion({
            success: false,
            message:
              'The approved records changed or could not be verified. Nothing ran. Check the current scope and propose again.',
            result: { status: 'conflict', proposal },
          });
        }

        approvedRecordIds = latest.ids;
      }

      if (
        'currentValues' in approvedProposal &&
        isDefined(approvedProposal.currentValues) &&
        Object.keys(approvedProposal.currentValues).length > 0
      ) {
        const { currentValues, objectNameSingular, recordId } =
          approvedProposal;

        const latestRecord = await readRecordFieldValues({
          executeTool: context.executeTool,
          objectNameSingular,
          recordId,
          fieldNames: Object.keys(currentValues),
        });

        // an update whose record cannot be read again cannot be shown to be safe, so it does not run
        if (!latestRecord.isFound) {
          return buildApprovalCompletion({
            success: false,
            message: `The user approved the call, but the record could not be read again, so nothing was run: ${latestRecord.error}`,
            result: {
              status: 'failed',
              proposal: approvedProposal,
              error: latestRecord.error,
            },
          });
        }

        if (!isEqual(latestRecord.values, currentValues)) {
          return buildApprovalCompletion({
            success: false,
            message:
              'The user approved the call, but the record changed since it was proposed, so nothing was run. Read the record again and propose a new call if it is still needed.',
            result: {
              status: 'conflict',
              proposal: approvedProposal,
              output: { latestValues: latestRecord.values },
            },
          });
        }

        if (
          approvedProposal.template === 'recordDelete' &&
          isDefined(currentValues.updatedAt)
        ) {
          approvedRecordIds = [recordId];
        }
      }

      const applicationRecheck = await recheckApplicationProposal({
        proposal: approvedProposal,
        executeTool: context.executeTool,
      });

      if (applicationRecheck.status === 'unreadable') {
        return buildApprovalCompletion({
          success: false,
          message: `The user approved the call, but the application could not be read again, so nothing was run: ${applicationRecheck.error}`,
          result: {
            status: 'failed',
            proposal: approvedProposal,
            error: applicationRecheck.error,
          },
        });
      }

      if (applicationRecheck.status === 'changed') {
        return buildApprovalCompletion({
          success: false,
          message:
            'The user approved the call, but the application changed since it was proposed, so nothing was run. Propose it again so the user can review what changed.',
          result: { status: 'conflict', proposal: approvedProposal },
        });
      }

      const toolOutput = await context.executeTool({
        toolName: approvedProposal.toolName,
        args:
          isDefined(proposal.recordScope) &&
          proposal.recordScope.operation !== 'merge_many'
            ? { filter: { id: { in: approvedRecordIds } } }
            : approvedProposal.arguments,
        ...(isDefined(approvedRecordIds) && { approvedRecordIds }),
      });

      if (
        toolOutput.success &&
        isDefined(approvedRecordIds) &&
        isDefined(proposal.recordScope) &&
        proposal.recordScope.operation !== 'merge_many'
      ) {
        const receipt = z
          .array(z.object({ id: z.guid() }))
          .safeParse(toolOutput.result);
        const returnedIds = new Set(
          receipt.success ? receipt.data.map(({ id }) => id) : [],
        );
        const confirmedCount = approvedRecordIds.filter((id) =>
          returnedIds.has(id),
        ).length;

        if (
          confirmedCount !== approvedRecordIds.length ||
          returnedIds.size !== confirmedCount
        ) {
          const message = `Deletion confirmed for ${confirmedCount} of ${approvedRecordIds.length} approved records. Check remaining records and permissions before proposing further changes. Do not repeat the batch.`;

          return buildApprovalCompletion({
            success: false,
            message,
            warnings: toolOutput.warnings,
            result: {
              status: 'failed',
              proposal: approvedProposal,
              output: toolOutput.result,
              error: message,
            },
          });
        }
      }

      // Only these sequential tools return bounded, confirmed items on failure.
      const isPartialBatch =
        ['update_fields', 'create_objects'].includes(
          resolveToolNameAlias(approvedProposal.toolName),
        ) && isDefined(toolOutput.result);

      return buildApprovalCompletion({
        success: toolOutput.success,
        message: `The user approved the call. ${toolOutput.message}`,
        warnings: toolOutput.warnings,
        result: {
          status: toolOutput.success ? 'approved' : 'failed',
          proposal: approvedProposal,
          ...(toolOutput.success || isPartialBatch
            ? { output: toolOutput.result }
            : {}),
          ...(!toolOutput.success
            ? { error: toolOutput.error ?? toolOutput.message }
            : {}),
        },
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      return buildApprovalCompletion({
        success: false,
        message: `The user approved the call, but it failed: ${errorMessage}`,
        result: {
          status: 'failed',
          proposal: approvedProposal,
          error: errorMessage,
        },
      });
    }
  },
  // only an approval runs something, so a rejection is never claimed
  toRunningToolResult: ({ output, input, pendingToolOutput }) =>
    output.decision === 'approve'
      ? {
          success: true,
          message: 'The user approved the call and it is running.',
          result: {
            status: 'running',
            proposal: buildApprovedProposal(
              readProposal(input, pendingToolOutput).proposal,
              output,
            ),
          } satisfies ProposeToolCallToolResult,
        }
      : undefined,
  toInterruptedToolResult: (input, runningToolOutput) => {
    const { proposal } = readProposal(input, runningToolOutput);

    return {
      success: false,
      message:
        proposal.template === 'recordUpdate'
          ? 'The approved update may have taken effect. Read the requested fields on the proposed record to check their current values. Do not resend the update.'
          : 'The user approved the call, but it was interrupted before its outcome was recorded, so it may or may not have run. Check before proposing it again.',
      result: {
        status: 'failed',
        proposal,
        error:
          'Interrupted before its outcome was recorded. It may or may not have run.',
      } satisfies ProposeToolCallToolResult,
    };
  },
  toSkippedToolResult: (input, pendingToolOutput) => ({
    success: true,
    message:
      'The user cancelled the proposed call by sending a new message instead of deciding on it. It was not run. The new message is not an approval: do not run the call unless the user asks for it again.',
    result: {
      status: 'skipped',
      proposal: readProposal(input, pendingToolOutput).proposal,
    } satisfies ProposeToolCallToolResult,
  }),
  queue: {
    toQueuedCompletion: ({ output, input, pendingToolOutput }) => {
      const { proposal, isReadable } = readProposal(input, pendingToolOutput);

      if (output.decision !== 'approve' || !isReadable) {
        return undefined;
      }

      return {
        toolResult: {
          success: true,
          message:
            'The user approved the call. It runs once every call of this step is answered.',
          result: {
            status: 'queued',
            proposal: buildApprovedProposal(proposal, output),
          } satisfies ProposeToolCallToolResult,
        },
        answerText: buildApprovalAnswerText(
          proposal,
          output.toolName ?? proposal.toolName,
          output.feedback?.trim(),
        ),
      };
    },
    toCancelledQueuedToolResult: ({ input, queuedToolOutput }) => ({
      success: true,
      message:
        'The user approved this call, but it was cancelled before it ran, so it was not run. Do not run it unless the user asks for it again.',
      result: {
        status: 'skipped',
        proposal: readProposal(input, queuedToolOutput).proposal,
      } satisfies ProposeToolCallToolResult,
    }),
  },
});
