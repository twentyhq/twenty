import { createClient } from '@clickhouse/client';

import { ClickHouseService } from 'src/database/clickhouse/clickhouse.service';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

jest.mock('@clickhouse/client', () => ({
  ...jest.requireActual('@clickhouse/client'),
  createClient: jest.fn(),
}));

const buildClickHouseService = () =>
  new ClickHouseService({
    get: () => 'http://localhost:8123/twenty',
  } as unknown as TwentyConfigService);

describe('ClickHouseService', () => {
  let insert: jest.Mock;
  let close: jest.Mock;

  beforeEach(() => {
    insert = jest.fn().mockResolvedValue(undefined);
    close = jest.fn().mockResolvedValue(undefined);
    jest.mocked(createClient).mockReturnValue({
      insert,
      close,
    } as unknown as ReturnType<typeof createClient>);
  });

  it('should close its clients only once the inserts in flight are done', async () => {
    let finishInsert: () => void = () => {};

    insert.mockReturnValue(
      new Promise<void>((resolve) => {
        finishInsert = resolve;
      }),
    );

    const clickHouseService = buildClickHouseService();
    const pendingInsert = clickHouseService.insert('usageEvent', [{ id: 1 }]);
    const destroy = clickHouseService.onModuleDestroy();

    await Promise.resolve();
    expect(insert).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();

    finishInsert();

    await expect(pendingInsert).resolves.toEqual({ success: true });
    await destroy;
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('should refuse inserts once shutting down', async () => {
    const clickHouseService = buildClickHouseService();

    await clickHouseService.onModuleDestroy();

    await expect(
      clickHouseService.insert('usageEvent', [{ id: 1 }]),
    ).resolves.toMatchObject({ success: false });
    expect(insert).not.toHaveBeenCalled();
  });
});
