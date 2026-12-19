import { Test } from '@nestjs/testing';

import { createClient } from '@clickhouse/client';

import { ClickHouseService } from 'src/database/clickhouse/clickhouse.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

jest.mock('@clickhouse/client', () => ({
  ...jest.requireActual('@clickhouse/client'),
  createClient: jest.fn(),
}));

describe('ClickHouseService.select', () => {
  const query = jest.fn();

  const buildClickHouseService = async (clickHouseUrl: string | undefined) => {
    const module = await Test.createTestingModule({
      providers: [
        ClickHouseService,
        {
          provide: TwentyConfigService,
          useValue: { get: jest.fn().mockReturnValue(clickHouseUrl) },
        },
      ],
    }).compile();

    return module.get(ClickHouseService);
  };

  beforeEach(() => {
    query.mockReset();
    jest
      .mocked(createClient)
      .mockImplementation(jest.fn().mockReturnValue({ query }));
  });

  it('returns the rows of a successful query', async () => {
    query.mockResolvedValue({ json: async () => [{ total: 1 }] });

    const clickHouseService = await buildClickHouseService('http://clickhouse');

    await expect(clickHouseService.select('SELECT 1')).resolves.toEqual([
      { total: 1 },
    ]);
  });

  it('returns no rows when ClickHouse is not configured', async () => {
    const clickHouseService = await buildClickHouseService(undefined);

    await expect(clickHouseService.select('SELECT 1')).resolves.toEqual([]);
  });

  it('rejects when the query fails instead of reporting no rows', async () => {
    query.mockRejectedValue(new Error('Connection refused'));

    const clickHouseService = await buildClickHouseService('http://clickhouse');

    await expect(clickHouseService.select('SELECT 1')).rejects.toThrow(
      'Connection refused',
    );
  });
});
