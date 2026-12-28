import { isDeepStrictEqual } from 'node:util';

import {
  type DatabaseCrudOperation,
  PROPOSE_TOOL_CALL_TOOL_NAME,
} from 'twenty-shared/ai';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

export const getRecordApprovalError = ({
  operation,
  toolName,
  args,
  context,
}: {
  operation: DatabaseCrudOperation;
  toolName: string;
  args: Record<string, unknown>;
  context: ToolContext;
}): ToolOutput | undefined => {
  if (!context.requiresRecordApproval) {
    return;
  }

  const { approvedToolName, approvedRecordIds } = context;
  const approved =
    approvedToolName === toolName && isNonEmptyArray(approvedRecordIds);

  switch (operation) {
    case 'delete_one':
      if (approved && isDeepStrictEqual(approvedRecordIds, [args.id])) {
        return;
      }
      break;
    case 'delete_many':
    case 'destroy_many':
      // Never execute the original open-ended filter, even if its count still matches.
      if (
        approved &&
        isDeepStrictEqual(args.filter, { id: { in: approvedRecordIds } })
      ) {
        return;
      }
      break;
    case 'merge_many':
      if (
        args.dryRun === true ||
        (approved && isDeepStrictEqual(args.ids, approvedRecordIds))
      ) {
        return;
      }
      break;
    default:
      return;
  }

  return {
    success: false,
    message: 'Approval required. No records changed.',
    error: `Review the exact targets and linked records affected. Use ${PROPOSE_TOOL_CALL_TOOL_NAME} to request approval for this operation. A question or a prior approval for different records cannot authorize it.`,
  };
};
