import { Test } from '@nestjs/testing';

import { ClickHouseService } from 'src/database/clickhouse/clickhouse.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const mockInsert = jest.fn();
const mockClose = jest.fn();

jest.mock('@clickhouse/client', () => ({
  ...jest.requireActual('@clickhouse/client'),
  createClient: () => ({ insert: mockInsert, close: mockClose }),
}));

const buildClickHouseService = async () => {
  const testingModule = await Test.createTestingModule({
    providers: [
      ClickHouseService,
      {
        provide: TwentyConfigService,
        useValue: { get: () => 'http://localhost:8123/twenty' },
      },
    ],
  }).compile();

  return testingModule.get(ClickHouseService);
};

describe('ClickHouseService', () => {
  beforeEach(() => {
    mockInsert.mockReset().mockResolvedValue(undefined);
    mockClose.mockReset().mockResolvedValue(undefined);
  });

  it('should refuse new inserts and close its clients only once the inserts in flight are done', async () => {
    let finishInsert: () => void = () => {};

    mockInsert.mockReturnValue(
      new Promise<void>((resolve) => {
        finishInsert = resolve;
      }),
    );

    const clickHouseService = await buildClickHouseService();
    const pendingInsert = clickHouseService.insert('usageEvent', [{ id: 1 }]);
    const destroy = clickHouseService.onModuleDestroy();

    await expect(
      clickHouseService.insert('usageEvent', [{ id: 2 }]),
    ).resolves.toMatchObject({ success: false });
    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockInsert).toHaveBeenCalledWith({
      table: 'usageEvent',
      values: [{ id: 1 }],
      format: 'JSONEachRow',
      clickhouse_settings: { async_insert: 1, wait_for_async_insert: 1 },
    });
    expect(mockClose).not.toHaveBeenCalled();

    finishInsert();

    await expect(pendingInsert).resolves.toEqual({ success: true });
    await destroy;
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it('should refuse inserts once shut down', async () => {
    const clickHouseService = await buildClickHouseService();

    await clickHouseService.onModuleDestroy();

    await expect(
      clickHouseService.insert('usageEvent', [{ id: 1 }]),
    ).resolves.toMatchObject({ success: false });
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
