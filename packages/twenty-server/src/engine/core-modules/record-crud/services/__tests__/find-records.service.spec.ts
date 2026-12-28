import { FieldMetadataType } from 'twenty-shared/types';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { type CommonFindManyQueryRunnerService } from 'src/engine/api/common/common-query-runners/common-find-many-query-runner.service';
import { type CommonSelectFieldsBuilder } from 'src/engine/api/common/common-select-fields/common-select-fields-builder';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type CommonApiContextBuilderService } from 'src/engine/core-modules/record-crud/services/common-api-context-builder.service';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { type FindRecordsParams } from 'src/engine/core-modules/record-crud/types/find-records-params.type';

const find = async ({
  totalCount,
  rowCount,
  failure,
  hasNextPage = false,
  ...params
}: {
  totalCount?: number;
  rowCount: number;
  failure?: Error;
  hasNextPage?: boolean;
} & Pick<FindRecordsParams, 'offset' | 'filter' | 'select'>) => {
  const execute = jest.fn().mockResolvedValue({
    results: {
      records: Array.from({ length: rowCount }, (_, index) => ({
        id: String(index),
        owner: null,
      })),
      totalCount,
      pageInfo: { hasNextPage },
    },
  });
  if (failure) {
    execute.mockRejectedValueOnce(failure);
  }

  const service = new FindRecordsService(
    { execute } as unknown as CommonFindManyQueryRunnerService,
    {
      build: jest.fn().mockResolvedValue({
        queryRunnerContext: {},
        selectedFields: {
          fields: { id: true, name: true, owner: true, createdAt: true },
        },
        flatObjectMetadata: { fieldIds: ['createdAt', 'restricted'] },
        flatFieldMetadataMaps: {
          universalIdentifierById: {
            createdAt: 'createdAt',
            restricted: 'restricted',
          },
          byUniversalIdentifier: {
            createdAt: {
              id: 'createdAt',
              universalIdentifier: 'createdAt',
              name: 'createdAt',
              type: FieldMetadataType.DATE_TIME,
            },
            restricted: {
              universalIdentifier: 'restricted',
              id: 'restricted',
              name: 'privateDate',
              type: FieldMetadataType.DATE,
            },
          },
        },
        unreadableFieldMetadataIds: new Set(['restricted']),
      }),
    } as unknown as CommonApiContextBuilderService,
    {
      findObjectSelectionMetadataIdsOrThrow: jest.fn().mockResolvedValue({}),
    } as unknown as CommonSelectFieldsBuilder,
  );

  const output = await service.execute({
    objectName: 'opportunity',
    authContext: {} as WorkspaceAuthContext,
    shouldBuildEffectiveSelectFields: true,
    select: ['owner'],
    ...params,
  });

  expect(execute).toHaveBeenCalledTimes(1);

  return output;
};

describe('FindRecordsService', () => {
  it('preserves the filter rejection and points to the link lookup', async () => {
    const output = await find({
      rowCount: 0,
      failure: new CommonQueryRunnerException(
        'Unknown field',
        CommonQueryRunnerExceptionCode.INVALID_ARGS_FILTER,
        { userFriendlyMessage: { id: 'unknown-field' } },
      ),
    });

    expect(output.success).toBe(false);
    expect(output.error).toBe('Unknown field');
    expect(output.message).toContain('filter the link object first');
  });

  it('distinguishes the filtered total from the page and advances by the rows returned', async () => {
    const output = await find({
      totalCount: 37,
      rowCount: 5,
      hasNextPage: true,
    });

    expect(output.result).toMatchObject({ count: 37, hasNextPage: true });
    expect(output.message).toContain(
      '37 opportunity records match. Showing rows 1–5.',
    );
    expect(output.message).toContain('Use offset 5');
  });

  it.each([
    { totalCount: 37, offset: 35, rowCount: 2, page: 'Showing rows 36–37' },
    { totalCount: 37, offset: 40, rowCount: 0, page: 'No rows at offset 40' },
    { totalCount: 0, offset: 0, rowCount: 0, page: 'No rows at offset 0' },
  ])(
    'stops on the last or empty page at offset $offset',
    async ({ page, ...params }) => {
      const output = await find(params);

      expect(output.message).toContain(
        `${params.totalCount} opportunity records match. ${page}`,
      );
      expect(output.message).not.toContain('Use offset');
    },
  );

  it('disclaims a missing aggregate while keeping the numeric fallback', async () => {
    const output = await find({ rowCount: 2 });

    expect(output.result?.count).toBe(0);
    expect(output.message).toContain(
      'unavailable. Ignore the zero placeholder',
    );
    expect(output.message).toContain('Showing rows 1–2');
  });

  it('retains logical grouping without claiming unsupported date bounds', async () => {
    const output = await find({
      totalCount: 2,
      rowCount: 2,
      filter: {
        or: [
          { createdAt: { gte: '2026-04-01' }, name: { eq: 'example' } },
          { createdAt: { is: 'NULL' } },
        ],
      },
    });

    expect(output.message).toContain(
      'or(and(createdAt gte 2026-04-01, name), createdAt)',
    );
    expect(output.message).not.toMatch(/example|NULL/);
  });

  it('shortens large filters without presenting a truncated date range', async () => {
    const output = await find({
      totalCount: 0,
      rowCount: 0,
      filter: {
        or: Array.from({ length: 30 }, () => ({
          createdAt: { lt: '2026-04-01' },
        })),
      },
    });

    expect(output.message).toContain(
      'createdAt (summary shortened, conditions omitted)',
    );
    expect(output.message).not.toContain('2026-04-01');
  });

  it('names the actual date bounds and omitted fields without disclosing other filter values or restricted names', async () => {
    const output = await find({
      totalCount: 2,
      rowCount: 2,
      select: ['owner', 'unknownField', 'privateDate'],
      filter: {
        and: [
          { createdAt: { gte: '2026-04-01T00:00:00+02:00' } },
          { createdAt: { lt: '2026-05-01T00:00:00+02:00' } },
          { not: { name: { eq: '2026-04-14' } } },
          { privateDate: { eq: '2026-04-19' } },
        ],
      },
    });

    expect(output.message).toContain(
      'and(createdAt gte 2026-04-01T00:00:00+02:00, createdAt lt 2026-05-01T00:00:00+02:00, not(name))',
    );
    expect(output.message).toContain('omitted');
    expect(output.warnings).toEqual([
      expect.stringContaining('unknownField'),
      expect.stringContaining('role restricts access'),
    ]);
    expect(JSON.stringify(output)).not.toMatch(
      /privateDate|2026-04-14|2026-04-19/,
    );
    expect(output.result?.records[0]).toHaveProperty('owner', null);
  });
});
