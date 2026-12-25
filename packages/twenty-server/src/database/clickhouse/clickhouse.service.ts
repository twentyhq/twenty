import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';

import {
  type ClickHouseClient,
  ClickHouseLogLevel,
  createClient,
} from '@clickhouse/client';
import { isDefined } from 'twenty-shared/utils';

import {
  ClickHouseException,
  ClickHouseExceptionCode,
} from 'src/database/clickhouse/clickhouse.exception';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

export type ClickHouseInsertOptions = {
  asyncInsertBusyTimeoutMaxMs?: number;
};

export type ClickHouseInsertResult =
  | { success: true }
  | { success: false; error: Error };

@Injectable()
export class ClickHouseService implements OnModuleInit, OnModuleDestroy {
  private mainClient: ClickHouseClient | undefined;
  private readonly logger = new Logger(ClickHouseService.name);

  constructor(private readonly twentyConfigService: TwentyConfigService) {
    if (this.twentyConfigService.get('CLICKHOUSE_URL')) {
      this.mainClient = createClient({
        url: this.twentyConfigService.get('CLICKHOUSE_URL'),
        compression: {
          response: true,
          request: true,
        },
        application: 'twenty',
        log: { level: ClickHouseLogLevel.OFF },
      });
    }
  }

  public getMainClient(): ClickHouseClient | undefined {
    return this.mainClient;
  }

  async onModuleInit() {
    if (this.mainClient) {
      try {
        await this.mainClient.ping();
      } catch (err) {
        this.logger.error('Error connecting to ClickHouse', err);
      }
    }
  }

  async onModuleDestroy() {
    const client = this.mainClient;

    this.mainClient = undefined;

    await client?.close();
  }

  // oxlint-disable-next-line typescript/no-explicit-any
  public async insert<T extends Record<string, any>>(
    table: string,
    values: T[],
    options: ClickHouseInsertOptions = {},
  ): Promise<ClickHouseInsertResult> {
    try {
      if (!isDefined(this.mainClient)) {
        return {
          success: false,
          error: new Error('No ClickHouse client available'),
        };
      }

      await this.insertInChunks(this.mainClient, table, values, {
        chunkSize: 1000,
        maxMemoryMB: 4,
        asyncInsertBusyTimeoutMaxMs: options.asyncInsertBusyTimeoutMaxMs,
      });

      return { success: true };
    } catch (err) {
      this.logger.error('Error inserting data into ClickHouse', err);

      return {
        success: false,
        error:
          err instanceof Error
            ? err
            : Object.assign(new Error(String(err)), { cause: err }),
      };
    }
  }

  public async select<T>(
    query: string,
    // oxlint-disable-next-line typescript/no-explicit-any
    params?: Record<string, any>,
  ): Promise<T[]> {
    try {
      if (!isDefined(this.mainClient)) {
        return [];
      }

      const resultSet = await this.mainClient.query({
        query,
        format: 'JSONEachRow',
        query_params: params,
      });

      const result = await resultSet.json<T>();

      return Array.isArray(result) ? result : [];
    } catch (err) {
      this.logger.error('Error executing select query in ClickHouse', err);

      return [];
    }
  }

  public async selectOrThrow<T>(
    query: string,
    // oxlint-disable-next-line typescript/no-explicit-any
    params?: Record<string, any>,
  ): Promise<T[]> {
    if (!this.mainClient) {
      throw new ClickHouseException(
        'ClickHouse client is not available',
        ClickHouseExceptionCode.CLIENT_NOT_AVAILABLE,
      );
    }

    const resultSet = await this.mainClient.query({
      query,
      format: 'JSONEachRow',
      query_params: params,
    });

    const result = await resultSet.json<T>();

    return Array.isArray(result) ? result : [];
  }

  public async createDatabase(databaseName: string): Promise<boolean> {
    try {
      if (!isDefined(this.mainClient)) {
        return false;
      }

      await this.mainClient.exec({
        query: `CREATE DATABASE IF NOT EXISTS ${databaseName}`,
      });

      return true;
    } catch (err) {
      this.logger.error('Error creating database in ClickHouse', err);

      return false;
    }
  }

  public async dropDatabase(databaseName: string): Promise<boolean> {
    try {
      if (!isDefined(this.mainClient)) {
        return false;
      }

      await this.mainClient.exec({
        query: `DROP DATABASE IF EXISTS ${databaseName}`,
      });

      return true;
    } catch (err) {
      this.logger.error('Error dropping database in ClickHouse', err);

      return false;
    }
  }

  public async executeCommand(
    query: string,
    // oxlint-disable-next-line typescript/no-explicit-any
    params?: Record<string, any>,
  ): Promise<boolean> {
    try {
      if (!isDefined(this.mainClient)) {
        return false;
      }

      await this.mainClient.command({
        query,
        query_params: params,
      });

      return true;
    } catch (err) {
      this.logger.error('Error executing command in ClickHouse', err);

      return false;
    }
  }

  // oxlint-disable-next-line typescript/no-explicit-any
  private async insertInChunks<T extends Record<string, any>>(
    client: ClickHouseClient,
    table: string,
    values: T[],
    options: {
      chunkSize?: number;
      maxMemoryMB?: number;
      asyncInsertBusyTimeoutMaxMs?: number;
    } = {},
  ): Promise<void> {
    const chunkSize = options.chunkSize ?? 1000;
    const maxMemoryMB = options.maxMemoryMB;

    let chunk: T[] = [];
    let currentSizeBytes = 0;

    const flush = async () => {
      if (chunk.length === 0) {
        return;
      }
      await client.insert({
        table,
        values: chunk,
        format: 'JSONEachRow',
        clickhouse_settings: {
          async_insert: 1,
          ...(options.asyncInsertBusyTimeoutMaxMs !== undefined
            ? {
                async_insert_busy_timeout_max_ms:
                  options.asyncInsertBusyTimeoutMaxMs,
              }
            : {}),
          wait_for_async_insert: 1,
        },
      });
      chunk = [];
      currentSizeBytes = 0;
    };

    for (const row of values) {
      const rowSize = Buffer.byteLength(JSON.stringify(row));

      chunk.push(row);
      currentSizeBytes += rowSize;

      const currentSizeMB = currentSizeBytes / 1024 / 1024;

      if (
        chunk.length >= chunkSize ||
        (maxMemoryMB !== undefined && currentSizeMB >= maxMemoryMB)
      ) {
        await flush();
      }
    }

    await flush();
  }
}
