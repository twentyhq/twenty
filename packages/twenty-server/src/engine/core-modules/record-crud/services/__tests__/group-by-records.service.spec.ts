import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';

import { type GroupByArgProcessorService } from 'src/engine/api/common/common-args-processors/group-by-arg-processor/group-by-arg-processor.service';
import { type CommonGroupByQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-group-by-query-runner.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { GroupByRecordsService } from 'src/engine/core-modules/record-crud/services/group-by-records.service';

describe('GroupByRecordsService', () => {
  it.each([
    { groupCount: 49, limit: 50, capped: false },
    { groupCount: 50, limit: 50, capped: true },
    { groupCount: 51, limit: 50, capped: true },
    {
      groupCount: QUERY_MAX_RECORDS + 1,
      limit: QUERY_MAX_RECORDS + 1,
      capped: true,
    },
  ])(
    'reports the returned group count and ordering for $groupCount groups at limit $limit',
    async ({ groupCount, limit, capped }) => {
      const execute = jest.fn(
        ({ limit: effectiveLimit }: { limit: number }) => ({
          results: Array.from(
            { length: Math.min(groupCount, effectiveLimit) },
            (_, index) => ({
              groupByDimensionValues: [String(index)],
              sumAmount: index,
            }),
          ),
        }),
      );
      const service = new GroupByRecordsService(
        { execute } as unknown as CommonGroupByQueryRunnerService,
        {
          build: jest.fn().mockResolvedValue({}),
        } as unknown as CommonApiContextBuilderService,
        {
          getAvailableAggregations: jest.fn(),
          resolveToolAggregateFieldKeyOrThrow: jest
            .fn()
            .mockReturnValue('sumAmount'),
        } as unknown as GroupByArgProcessorService,
      );
      const output = await service.execute({
        objectName: 'opportunity',
        authContext: {} as WorkspaceAuthContext,
        groupBy: [{ ownerId: true }],
        aggregateOperation: 'SUM',
        aggregateFieldName: 'amount.amountMicros',
        orderBy: 'ASC',
        limit,
      });

      const returned = Math.min(groupCount, limit, QUERY_MAX_RECORDS);

      expect(execute).toHaveBeenCalledTimes(1);
      expect(output.result?.groupCount).toBe(returned);
      expect(output.message).toContain(
        `Returned ${returned} groups ordered by SUM(amount.amountMicros) ASC`,
      );
      expect(output.message.includes('More groups may exist')).toBe(capped);
      expect(output.message).not.toContain('offset');
    },
  );
});
