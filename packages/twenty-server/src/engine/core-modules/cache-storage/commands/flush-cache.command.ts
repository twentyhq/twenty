import { CACHE_MANAGER, type Cache } from '@nestjs/cache-manager';
import { Inject, Logger } from '@nestjs/common';

import { Command, CommandRunner, Option } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { isNonEmptyString } from '@sniptt/guards';

import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';

const NAMESPACE_VALUES = Object.values(
  CacheStorageNamespace,
) as CacheStorageNamespace[];

@Command({
  name: 'cache:flush',
  description:
    'Flush cache Redis (REDIS_URL) for namespaces and a pattern. Omit --namespace to flush all namespaces. Run: npx nx run twenty-server:command cache:flush',
})
export class FlushCacheCommand extends CommandRunner {
  private readonly logger = new Logger(FlushCacheCommand.name);

  constructor(
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    private readonly twentyConfigService: TwentyConfigService,
  ) {
    super();
  }

  async run(
    _passedParams: string[],
    options?: Record<string, string>,
  ): Promise<void> {
    try {
      const namespaceArg = options?.namespace;
      const namespacesToFlush =
        this.computeNamespacesToFlushOrThrow(namespaceArg);
      const pattern = options?.pattern ?? '*';

      this.logger.log(
        namespacesToFlush.length === NAMESPACE_VALUES.length
          ? `Flushing all namespaces for pattern: ${pattern}...`
          : `Flushing namespaces ${namespacesToFlush.join(', ')} for pattern: ${pattern}...`,
      );

      for (const namespace of namespacesToFlush) {
        const cacheStorage = new CacheStorageService(
          this.cacheManager,
          namespace,
          this.twentyConfigService.get('REDIS_CACHE_PREFIX'),
        );

        await cacheStorage.flushByPattern(pattern);
      }

      this.logger.log('Cache flushed');
    } catch (error) {
      this.logger.error(error.message);
    }
  }

  private computeNamespacesToFlushOrThrow(
    value: unknown,
  ): CacheStorageNamespace[] {
    if (!isDefined(value)) {
      return NAMESPACE_VALUES;
    }

    if (!isNonEmptyString(value)) {
      throw new Error(
        `Invalid --namespace: ${value}. Valid values: ${NAMESPACE_VALUES.join(', ')}`,
      );
    }

    return value
      .split(',')
      .map((namespace) => this.parseNamespaceOrThrow(namespace.trim()));
  }

  private parseNamespaceOrThrow(value: string): CacheStorageNamespace {
    if (!NAMESPACE_VALUES.includes(value as CacheStorageNamespace)) {
      throw new Error(
        `Invalid --namespace: ${value}. Valid values: ${NAMESPACE_VALUES.join(', ')}`,
      );
    }

    return value as CacheStorageNamespace;
  }

  @Option({
    flags: '-n, --namespace <namespace>',
    description: `Comma-separated cache namespaces to flush. Omit to flush all. Among: ${NAMESPACE_VALUES.join(', ')}`,
  })
  parseNamespaceOption(val: string): string {
    return val;
  }

  @Option({
    flags: '-p, --pattern <pattern>',
    description:
      'Pattern within the namespace (default *). REDIS_CACHE_PREFIX is applied automatically.',
  })
  parsePattern(val: string): string {
    return val;
  }
}
