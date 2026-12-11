import { Injectable, type OnModuleDestroy } from '@nestjs/common';

import {
  type ConfigCacheEntry,
  type ConfigKey,
  type ConfigValue,
} from './interfaces/config-cache-entry.interface';

@Injectable()
export class ConfigCacheService implements OnModuleDestroy {
  private readonly foundConfigValuesCache: Map<
    ConfigKey,
    ConfigCacheEntry<ConfigKey>
  >;

  constructor() {
    this.foundConfigValuesCache = new Map();
  }

  get<T extends ConfigKey>(key: T): ConfigValue<T> | undefined {
    const entry = this.foundConfigValuesCache.get(key);

    if (!entry) {
      return undefined;
    }

    return entry.value as ConfigValue<T>;
  }

  set<T extends ConfigKey>(key: T, value: ConfigValue<T>): void {
    this.foundConfigValuesCache.set(key, { value });
  }

  clear(key: ConfigKey): void {
    this.foundConfigValuesCache.delete(key);
  }

  clearAll(): void {
    this.foundConfigValuesCache.clear();
  }

  getCacheInfo(): {
    foundConfigValues: number;
    cacheKeys: string[];
  } {
    return {
      foundConfigValues: this.foundConfigValuesCache.size,
      cacheKeys: Array.from(this.foundConfigValuesCache.keys()),
    };
  }

  onModuleDestroy() {
    this.clearAll();
  }
}
