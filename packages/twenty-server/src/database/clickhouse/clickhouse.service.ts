import {
  Injectable,
  Logger,
  type OnApplicationShutdown,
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
  clientId?: string;
  asyncInsertBusyTimeoutMaxMs?: number;
};

export type ClickHouseInsertResult =
  | { success: true }
  | { success: false; error: Error };

@Injectable()
export class ClickHouseService implements OnModuleInit, OnApplicationShutdown {
  private mainClient: ClickHouseClient | undefined;
  private clients: Map<string, ClickHouseClient> = new Map();
  private isClientInitializing: Map<string, boolean> = new Map();
  private isDestroyed = false;
  private readonly pendingInserts = new Set<Promise<ClickHouseInsertResult>>();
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

  public async connectToClient(
    clientId: string,
    url?: string,
  ): Promise<ClickHouseClient | undefined> {
    if (!this.twentyConfigService.get('CLICKHOUSE_URL')) {
      return undefined;
    }

    while (this.isClientInitializing.get(clientId)) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    if (this.isDestroyed) {
      return undefined;
    }

    if (this.clients.has(clientId)) {
      return this.clients.get(clientId);
    }

    this.isClientInitializing.set(clientId, true);

    try {
      const clientInstance = await this.createAndInitializeClient(url);

      if (this.isDestroyed) {
        await clientInstance.close();

        return undefined;
      }

      this.clients.set(clientId, clientInstance);

      return clientInstance;
    } catch (err) {
      this.logger.error(
        `Error connecting to ClickHouse client ${clientId}`,
        err,
      );

      return undefined;
    } finally {
      this.isClientInitializing.delete(clientId);
    }
  }

  private async createAndInitializeClient(
    url?: string,
  ): Promise<ClickHouseClient> {
    const client = createClient({
      url: url ?? this.twentyConfigService.get('CLICKHOUSE_URL'),
      compression: {
        response: true,
        request: true,
      },
      application: 'twenty',
      log: { level: ClickHouseLogLevel.OFF },
    });

    await client.ping();

    return client;
  }

  public async disconnectFromClient(clientId: string) {
    if (!this.clients.has(clientId)) {
      return;
    }

    const client = this.clients.get(clientId);

    if (client) {
      await client.close();
    }

    this.clients.delete(clientId);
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

  // Nest calls this after every onModuleDestroy and after the HTTP server stops, so queue workers and buffer flushes can still write
  async onApplicationShutdown() {
    this.isDestroyed = true;

    // An insert still in flight when its client closes can reopen a socket that nothing closes
    await Promise.all(this.pendingInserts);

    const clients = [this.mainClient, ...this.clients.values()].filter(
      isDefined,
    );

    this.mainClient = undefined;
    this.clients.clear();

    await Promise.all(clients.map((client) => client.close()));
  }

  // oxlint-disable-next-line typescript/no-explicit-any
  public async insert<T extends Record<string, any>>(
    table: string,
    values: T[],
    options: ClickHouseInsertOptions = {},
  ): Promise<ClickHouseInsertResult> {
    if (this.isDestroyed) {
      return {
        success: false,
        error: new Error('ClickHouse is shutting down'),
      };
    }

    const pendingInsert = this.insertOrReportError(table, values, options);

    this.pendingInserts.add(pendingInsert);

    try {
      return await pendingInsert;
    } finally {
      this.pendingInserts.delete(pendingInsert);
    }
  }

  // oxlint-disable-next-line typescript/no-explicit-any
  private async insertOrReportError<T extends Record<string, any>>(
    table: string,
    values: T[],
    options: ClickHouseInsertOptions,
  ): Promise<ClickHouseInsertResult> {
    try {
      const client = options.clientId
        ? await this.connectToClient(options.clientId)
        : this.mainClient;

      if (!client) {
        return {
          success: false,
          error: new Error(
            `No ClickHouse client available${options.clientId ? ` for client ${options.clientId}` : ''}`,
          ),
        };
      }

      await this.insertInChunks(client, table, values, {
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
    clientId?: string,
  ): Promise<T[]> {
    try {
      const client = clientId
        ? await this.connectToClient(clientId)
        : this.mainClient;

      if (!client) {
        return [];
      }

      const resultSet = await client.query({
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
      if (!this.mainClient) {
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
      if (!this.mainClient) {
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
    clientId?: string,
  ): Promise<boolean> {
    try {
      const client = clientId
        ? await this.connectToClient(clientId)
        : this.mainClient;

      if (!client) {
        return false;
      }

      await client.command({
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
