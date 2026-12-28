import { createHash } from 'node:crypto';

import {
  MUTATION_MAX_MERGE_RECORDS,
  QUERY_MAX_RECORDS,
} from 'twenty-shared/constants';
import { isDefined, isPlainObject, sortKeysDeeply } from 'twenty-shared/utils';
import { z } from 'zod';

import { isRecordFilterEmpty } from 'src/engine/api/common/common-query-runners/utils/is-record-filter-empty.util';
import { type PausingToolCompletionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion-context.type';

export const recordMutationScopeSchema = z.object({
  operation: z.enum(['delete_many', 'destroy_many', 'merge_many']),
  checksum: z.string().length(64),
});

export type RecordMutationScope = z.infer<typeof recordMutationScopeSchema>;

const MAX_SCOPE_PAGES = 5;

const mergeArgumentsSchema = z.strictObject({
  ids: z.array(z.guid()).min(2).max(MUTATION_MAX_MERGE_RECORDS),
  conflictPriorityIndex: z.number().int().nonnegative(),
  dryRun: z.literal(false).optional(),
});

const recordsPageSchema = z.object({
  // PostgreSQL COUNT can arrive as a decimal string. Reject lossy coercions.
  count: z
    .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
    .pipe(z.number().int().nonnegative()),
  hasNextPage: z.boolean(),
  records: z.array(
    z.object({
      id: z.guid(),
      updatedAt: z.string().min(1),
    }),
  ),
});

const getScopeFilter = (
  operation: RecordMutationScope['operation'],
  args: Record<string, unknown>,
) => {
  if (operation === 'merge_many') {
    const merge = mergeArgumentsSchema.safeParse(args);

    if (
      !merge.success ||
      !isDefined(merge.data.ids[merge.data.conflictPriorityIndex])
    ) {
      return {
        error:
          'Propose a merge with distinct ids and a valid conflictPriorityIndex. Run dryRun previews directly.',
      };
    }

    return { filter: { id: { in: merge.data.ids } }, merge: merge.data };
  }

  if (
    Object.keys(args).length !== 1 ||
    !isPlainObject(args.filter) ||
    isRecordFilterEmpty(args.filter)
  ) {
    return { error: 'Propose the deletion with a nonempty filter.' };
  }

  // Reads exclude deleted rows by default, whereas destroy includes both states.
  const active = { deletedAt: { is: 'NULL' } };
  const targetState =
    operation === 'destroy_many'
      ? { or: [active, { deletedAt: { is: 'NOT_NULL' } }] }
      : active;

  return { filter: { and: [args.filter, targetState] } };
};

export const readRecordMutationScope = async ({
  toolName,
  operation,
  args,
  executeTool,
}: {
  toolName: string;
  operation: RecordMutationScope['operation'];
  args: Record<string, unknown>;
  executeTool: PausingToolCompletionContext['executeTool'];
}): Promise<
  | { error: string }
  | { ids: string[]; scope: RecordMutationScope; findToolName: string }
> => {
  const target = getScopeFilter(operation, args);

  if (isDefined(target.error)) {
    return { error: target.error };
  }

  if (!toolName.startsWith(`${operation}_`)) {
    return { error: 'Could not resolve the record tool for this approval.' };
  }

  const findToolName = toolName.replace(operation, 'find_many');
  const revisions = new Map<string, string>();
  let expectedCount: number | undefined;

  for (let page = 0; page < MAX_SCOPE_PAGES; page++) {
    const result = await executeTool({
      toolName: findToolName,
      args: {
        filter: target.filter,
        select: ['id', 'updatedAt'],
        limit: QUERY_MAX_RECORDS,
        offset: revisions.size,
      },
    });

    if (!result.success) {
      return { error: result.error ?? result.message };
    }

    const parsed = recordsPageSchema.safeParse(result.result);

    if (!parsed.success) {
      return {
        error:
          'Could not verify all target IDs and revisions. Check read permissions before proposing the change.',
      };
    }

    const { records, count, hasNextPage } = parsed.data;

    if (count > MAX_SCOPE_PAGES * QUERY_MAX_RECORDS) {
      return {
        error: `The approval covers too many records. Narrow the filter to at most ${MAX_SCOPE_PAGES * QUERY_MAX_RECORDS} records.`,
      };
    }

    expectedCount ??= count;

    if (count !== expectedCount || records.length === 0) {
      return {
        error:
          'No stable matching set of records was found. Check the filter and propose again.',
      };
    }

    for (const { id, updatedAt } of records) {
      if (revisions.has(id)) {
        return {
          error:
            'The matching records changed during the preview. Read the targets again.',
        };
      }

      revisions.set(id, updatedAt);
    }

    if (hasNextPage) {
      continue;
    }

    const sortedIds = [...revisions.keys()].sort();
    const ids = target.merge?.ids ?? sortedIds;

    if (
      sortedIds.length !== count ||
      ids.length !== count ||
      new Set(ids).size !== count ||
      !ids.every((id) => revisions.has(id))
    ) {
      return {
        error:
          'The full target set could not be verified. Check the records and propose again.',
      };
    }

    // Keep a compact snapshot across the pause, then pin the write to the rechecked IDs.
    const checksum = createHash('sha256')
      .update(
        JSON.stringify([
          toolName,
          sortKeysDeeply(args),
          ids.map((id) => [id, revisions.get(id)]),
        ]),
      )
      .digest('hex');

    return { ids, scope: { operation, checksum }, findToolName };
  }

  return {
    error:
      'Could not read all matching records. Narrow the filter and propose again.',
  };
};
