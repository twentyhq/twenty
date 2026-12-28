import { ToolCategory } from 'twenty-shared/ai';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { RelationType } from 'twenty-shared/types';

import {
  buildProposeToolCallPendingOutput,
  PROPOSE_TOOL_CALL_PAUSING_TOOL,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/propose-tool-call.pausing-tool';
import { resolveProposedToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/resolve-proposed-tool-call.util';

const FIRST_ID = '00000000-1111-4000-8000-000000000001';
const SECOND_ID = '00000000-1111-4000-8000-000000000002';
const OTHER_ID = '00000000-1111-4000-8000-000000000003';
const UPDATED_AT = '2026-03-14T01:02:03.000Z';
const FILTER = { status: { eq: 'ARCHIVED' } };
const APPROVE = { decision: 'approve' };
const NO_FIELDS = { success: false, message: 'No access to metadata' };

const page = (
  ids: string[],
  count: unknown = ids.length,
  hasNextPage = false,
) => ({
  success: true,
  message: 'Found records',
  result: {
    records: ids.map((id) => ({ id, updatedAt: UPDATED_AT })),
    count,
    hasNextPage,
  },
});

type Operation = 'delete_one' | 'delete_many' | 'destroy_many' | 'merge_many';

const propose = async (
  executeTool: jest.Mock,
  operation: Operation = 'delete_many',
  args: Record<string, unknown> = { filter: FILTER },
) => {
  const input = {
    toolName: `${operation}_${operation === 'delete_one' ? 'asset' : 'assets'}`,
    summary: 'Clean up the selected assets.',
    arguments: args,
  };
  const resolution = await resolveProposedToolCall({
    input,
    findTool: async (name) => ({
      name,
      label: 'Asset',
      description: '',
      category: ToolCategory.DATABASE_CRUD,
      executionRef: {
        kind: 'database_crud',
        operation,
        objectNameSingular: 'asset',
      },
      ...(operation === 'delete_one' && {
        approval: { template: 'recordDelete' },
      }),
    }),
    executeTool,
  });

  if ('error' in resolution) {
    throw new Error(resolution.error);
  }

  const pending = buildProposeToolCallPendingOutput(resolution.proposal);
  const call = PROPOSE_TOOL_CALL_PAUSING_TOOL.parseCall(input, pending);

  if (!call) {
    throw new Error('Expected a valid proposal');
  }

  return { call, input, proposal: resolution.proposal };
};

describe('record mutation approvals', () => {
  it('previews only readable links and runs a queued deletion against exactly the approved set', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(page([FIRST_ID], '2', true))
      .mockResolvedValueOnce(page([SECOND_ID], '2'))
      .mockResolvedValueOnce({
        success: true,
        result: {
          fields: ['orders', 'privateOrders'].map((name) => ({
            name,
            settings: { relationType: RelationType.ONE_TO_MANY },
          })),
        },
      })
      .mockResolvedValueOnce({
        success: true,
        result: { records: [{ orders: [{ id: OTHER_ID }] }] },
      })
      .mockResolvedValueOnce(page([SECOND_ID, FIRST_ID]))
      .mockResolvedValueOnce({
        success: true,
        message: 'Deleted',
        result: [{ id: SECOND_ID }, { id: FIRST_ID }],
      });

    const { call, input, proposal } = await propose(executeTool);

    expect(proposal.summary).toContain('Soft-delete 2 asset records');
    expect(proposal.summary).toContain('orders (1)');
    expect(proposal.summary).not.toContain('privateOrders');
    expect(executeTool).toHaveBeenNthCalledWith(2, {
      toolName: 'find_many_assets',
      args: expect.objectContaining({ offset: 1, limit: QUERY_MAX_RECORDS }),
    });

    const queued = call.queue?.toQueuedCompletion(APPROVE);
    const queuedCall = PROPOSE_TOOL_CALL_PAUSING_TOOL.parseCall(
      input,
      JSON.parse(JSON.stringify(queued?.toolResult)),
    );
    const completion = await queuedCall?.complete({
      output: APPROVE,
      context: { executeTool },
    });

    expect(completion?.toolResult).toMatchObject({
      result: { status: 'approved' },
    });
    expect(executeTool).toHaveBeenLastCalledWith({
      toolName: 'delete_many_assets',
      args: { filter: { id: { in: [FIRST_ID, SECOND_ID] } } },
      approvedRecordIds: [FIRST_ID, SECOND_ID],
    });
  });

  it.each(['', ' 1', '1.0', '1e0', '-1', true, null, 1.5])(
    'refuses a malformed matching count %p',
    async (count) => {
      const executeTool = jest.fn().mockResolvedValue(page([FIRST_ID], count));

      await expect(propose(executeTool)).rejects.toThrow('Could not verify');
      expect(executeTool).toHaveBeenCalledTimes(1);
    },
  );

  it('reports only confirmed deletions when the write returns fewer rows', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(page([FIRST_ID, SECOND_ID], '2'))
      .mockResolvedValueOnce(NO_FIELDS)
      .mockResolvedValueOnce(page([FIRST_ID, SECOND_ID], '2'))
      .mockResolvedValueOnce({
        success: true,
        message: 'Deleted',
        result: [{ id: FIRST_ID }],
      });
    const { call } = await propose(executeTool);
    const completion = await call.complete({
      output: APPROVE,
      context: { executeTool },
    });

    expect(completion.toolResult).toMatchObject({
      success: false,
      message: expect.stringContaining('1 of 2'),
      result: { status: 'failed', output: [{ id: FIRST_ID }] },
    });
    expect(executeTool).toHaveBeenCalledTimes(4);
  });

  it.each([
    ['same count and different members', page([SECOND_ID, OTHER_ID])],
    ['different count', page([FIRST_ID])],
    ['lost access', NO_FIELDS],
    [
      'a changed record',
      {
        success: true,
        result: {
          ...page([FIRST_ID, SECOND_ID]).result,
          records: [
            { id: FIRST_ID, updatedAt: UPDATED_AT },
            { id: SECOND_ID, updatedAt: '2026-03-15T00:00:00Z' },
          ],
        },
      },
    ],
  ])('runs nothing when rechecking finds %s', async (_reason, changed) => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(page([FIRST_ID, SECOND_ID]))
      .mockResolvedValueOnce(NO_FIELDS);
    const { call } = await propose(executeTool);
    const recheck = jest.fn().mockResolvedValueOnce(changed);
    const completion = await call.complete({
      output: APPROVE,
      context: { executeTool: recheck },
    });

    expect(completion.toolResult).toMatchObject({
      success: false,
      result: { status: 'conflict' },
    });
    expect(recheck).toHaveBeenCalledTimes(1);
    expect(recheck).toHaveBeenCalledWith(
      expect.objectContaining({ toolName: 'find_many_assets' }),
    );
  });

  it('rechecks permanent deletes across active and deleted records, refusing edits to the filter', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(page([FIRST_ID]))
      .mockResolvedValueOnce(NO_FIELDS);
    const { call, proposal } = await propose(executeTool, 'destroy_many');

    expect(proposal.summary).toContain('Permanently delete');
    expect(proposal.summary).toContain('unknown');
    expect(executeTool).toHaveBeenNthCalledWith(1, {
      toolName: 'find_many_assets',
      args: expect.objectContaining({
        filter: {
          and: [
            FILTER,
            {
              or: [
                { deletedAt: { is: 'NULL' } },
                { deletedAt: { is: 'NOT_NULL' } },
              ],
            },
          ],
        },
      }),
    });
    expect(
      call.validate({
        ...APPROVE,
        arguments: { filter: { id: { eq: OTHER_ID } } },
      }),
    ).toMatchObject({ isValid: false });
    const complete = jest.fn();

    await call.complete({
      output: { decision: 'reject' },
      context: { executeTool: complete },
    });
    expect(complete).not.toHaveBeenCalled();
  });

  it('refuses a stored priority change even when all IDs still match', async () => {
    const args = { ids: [SECOND_ID, FIRST_ID], conflictPriorityIndex: 1 };
    const executeTool = jest.fn().mockResolvedValue(page(args.ids));
    const { input, proposal } = await propose(executeTool, 'merge_many', args);
    const pending = buildProposeToolCallPendingOutput({
      ...proposal,
      arguments: { ...args, conflictPriorityIndex: 0 },
    });
    const call = PROPOSE_TOOL_CALL_PAUSING_TOOL.parseCall(input, pending);
    const completion = await call?.complete({
      output: APPROVE,
      context: { executeTool },
    });

    expect(completion?.toolResult).toMatchObject({
      result: { status: 'conflict' },
    });
    expect(executeTool).toHaveBeenCalledTimes(2);
  });

  it('preserves merge order, priority and operation across approval', async () => {
    const args = {
      ids: [SECOND_ID, FIRST_ID],
      conflictPriorityIndex: 1,
      dryRun: false,
    };
    const executeTool = jest
      .fn()
      .mockResolvedValue(page([FIRST_ID, SECOND_ID]));
    const { call, proposal } = await propose(executeTool, 'merge_many', args);

    expect(proposal.summary).toContain('into record 2');
    expect(
      call.validate({
        ...APPROVE,
        arguments: { ...args, conflictPriorityIndex: 0 },
      }),
    ).toMatchObject({ isValid: false });
    expect(
      call.validate({ ...APPROVE, toolName: 'destroy_many_assets' }),
    ).toMatchObject({ isValid: false });
    await call.complete({ output: APPROVE, context: { executeTool } });
    expect(executeTool).toHaveBeenLastCalledWith({
      toolName: 'merge_many_assets',
      args,
      approvedRecordIds: args.ids,
    });
  });

  it('passes only the reviewed id after checking the single-record revision', async () => {
    const executeTool = jest
      .fn()
      .mockResolvedValueOnce(page([FIRST_ID]))
      .mockResolvedValueOnce(NO_FIELDS)
      .mockResolvedValueOnce(page([FIRST_ID]))
      .mockResolvedValueOnce({ success: true, message: 'Deleted' });
    const { call } = await propose(executeTool, 'delete_one', { id: FIRST_ID });

    expect(
      call.validate({ ...APPROVE, arguments: { id: OTHER_ID } }),
    ).toMatchObject({ isValid: false });
    await call.complete({ output: APPROVE, context: { executeTool } });
    expect(executeTool).toHaveBeenLastCalledWith({
      toolName: 'delete_one_asset',
      args: { id: FIRST_ID },
      approvedRecordIds: [FIRST_ID],
    });
  });

  it.each([
    page([]),
    page([FIRST_ID], 2),
    page([FIRST_ID], 100_000, true),
    {
      success: true,
      result: { ...page([FIRST_ID]).result, records: [{ id: FIRST_ID }] },
    },
  ])(
    'refuses an empty, partial, excessive or unverifiable scope',
    async (result) => {
      await expect(
        propose(jest.fn().mockResolvedValue(result)),
      ).rejects.toThrow();
    },
  );

  it('never turns an empty filter into an executable deletion', async () => {
    const executeTool = jest.fn();

    await expect(
      propose(executeTool, 'delete_many', { filter: {} }),
    ).rejects.toThrow('nonempty filter');
    expect(executeTool).not.toHaveBeenCalled();
  });
});
