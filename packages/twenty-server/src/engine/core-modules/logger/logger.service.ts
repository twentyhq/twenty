import {
  ConsoleLogger,
  Inject,
  Injectable,
  type LogLevel,
  LoggerService as LoggerServiceInterface,
} from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { LOGGER_DRIVER } from 'src/engine/core-modules/logger/logger.constants';
import { type TwentyLogLevel } from 'src/engine/core-modules/logger/interfaces';
import { getLogContext } from 'src/engine/core-modules/logger/storage/log-context.storage';

type LoggerDriverType = ConsoleLogger & {
  options?: {
    logLevels?: LogLevel[];
  };
};

@Injectable()
export class LoggerService implements LoggerServiceInterface {
  private readonly perfTimers = new Map<string, number>();

  constructor(@Inject(LOGGER_DRIVER) private driver: LoggerDriverType) {}

  private isPerfLoggingEnabled() {
    return (
      (
        this.driver.options?.logLevels as TwentyLogLevel[] | undefined
      )?.includes('performance') ?? false
    );
  }

  private prefixWithLogContext(message: unknown): unknown {
    const logContext = getLogContext();

    if (!isDefined(logContext) || typeof message !== 'string') {
      return message;
    }

    return `[worker ${logContext.workerId}] ${message}`;
  }

  log(message: unknown, category: string, ...optionalParams: unknown[]) {
    this.driver.log.apply(this.driver, [
      this.prefixWithLogContext(message),
      category,
      ...optionalParams,
    ]);
  }

  error(message: unknown, category: string, ...optionalParams: unknown[]) {
    this.driver.error.apply(this.driver, [
      this.prefixWithLogContext(message),
      category,
      ...optionalParams,
    ]);
  }

  warn(message: unknown, category: string, ...optionalParams: unknown[]) {
    this.driver.warn.apply(this.driver, [
      this.prefixWithLogContext(message),
      category,
      ...optionalParams,
    ]);
  }

  debug?(message: unknown, category: string, ...optionalParams: unknown[]) {
    this.driver.debug?.apply(this.driver, [
      this.prefixWithLogContext(message),
      category,
      ...optionalParams,
    ]);
  }

  verbose?(message: unknown, category: string, ...optionalParams: unknown[]) {
    this.driver.verbose?.apply(this.driver, [
      this.prefixWithLogContext(message),
      category,
      ...optionalParams,
    ]);
  }

  setLogLevels(levels: LogLevel[]) {
    this.driver.setLogLevels?.apply(this.driver, [levels]);
  }

  perf(message: unknown, category: string, ...optionalParams: unknown[]) {
    if (!this.isPerfLoggingEnabled()) {
      return;
    }

    this.driver.log.apply(this.driver, [message, category, ...optionalParams]);
  }

  perfTime(category: string, label: string) {
    if (!this.isPerfLoggingEnabled()) {
      return;
    }

    this.perfTimers.set(`${category}::${label}`, performance.now());
  }

  perfTimeEnd(category: string, label: string) {
    if (!this.isPerfLoggingEnabled()) {
      return;
    }

    const key = `${category}::${label}`;
    const startedAt = this.perfTimers.get(key);

    if (startedAt === undefined) {
      return;
    }

    this.perfTimers.delete(key);

    const durationMs = performance.now() - startedAt;

    this.driver.log.apply(this.driver, [
      `${label}: ${durationMs.toFixed(1)}ms`,
      category,
    ]);
  }
}
