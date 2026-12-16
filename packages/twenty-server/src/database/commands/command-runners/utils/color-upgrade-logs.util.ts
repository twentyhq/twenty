import { AsyncLocalStorage } from 'async_hooks';

import { type ConsoleLogger } from '@nestjs/common';

import chalk from 'chalk';
import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { UPGRADE_LOG_PREFIX } from 'src/engine/core-modules/upgrade/utils/format-upgrade-log.util';

const workerIdStorage = new AsyncLocalStorage<number>();

// Callers only enable this on a TTY, so skip chalk's TERM-based detection.
const terminalChalk = new chalk.Instance({ level: 3 });

const WORKER_COLORS = ['#79c0ff', '#ffa657', '#56d4dd', '#ff7eb6'].map(
  (hexColor) => terminalChalk.hex(hexColor),
);
const DATABASE_MONITOR_COLOR = terminalChalk.hex('#d2a8ff');
const DATABASE_PAUSED_COLOR = terminalChalk.hex('#f2cc60');
const DATABASE_RESUMED_COLOR = terminalChalk.hex('#7ee787');
const PRESSURE_COLOR = terminalChalk.hex('#ff7b72');
const UPGRADE_LOG_PREFIX_COLOR = terminalChalk.hex('#8b949e');

const COLORED_LOG_LEVELS = ['log', 'warn', 'debug', 'verbose'] as const;

type LoggerDriver = Pick<ConsoleLogger, (typeof COLORED_LOG_LEVELS)[number]>;

export const withWorkerLogColor = <TResult>(
  workerId: number,
  callback: () => TResult,
): TResult => workerIdStorage.run(workerId, callback);

const getWorkerColor = (workerId: number) =>
  WORKER_COLORS[Math.abs(workerId - 1) % WORKER_COLORS.length];

const getDatabaseMonitorColor = (event: string | undefined) => {
  switch (event) {
    case 'database.paused':
    case 'workspace.waiting':
      return DATABASE_PAUSED_COLOR;
    case 'database.resumed':
      return DATABASE_RESUMED_COLOR;
    default:
      return event?.startsWith('database.')
        ? DATABASE_MONITOR_COLOR
        : undefined;
  }
};

const colorStructuredLine = (line: string): string =>
  line
    .replace(UPGRADE_LOG_PREFIX, UPGRADE_LOG_PREFIX_COLOR(UPGRADE_LOG_PREFIX))
    .replace(
      / (workerId=(\d+))/,
      (_, token: string, workerId: string) =>
        ` ${getWorkerColor(Number(workerId)).bold(token)}`,
    )
    .replace(
      / pressure=(?!none\b)(\S+)/,
      (_, pressure: string) => ` pressure=${PRESSURE_COLOR(pressure)}`,
    );

const colorMessage = (message: string): string => {
  const lines = message.split('\n');
  const workerId = workerIdStorage.getStore();
  const event = lines
    .find((line) => line.startsWith(UPGRADE_LOG_PREFIX))
    ?.match(/ event=(\S+)/)?.[1];

  return lines
    .map((line, index) => {
      if (line.startsWith(UPGRADE_LOG_PREFIX)) {
        return colorStructuredLine(line);
      }

      if (isDefined(workerId)) {
        const workerTag =
          index === 0 ? `${terminalChalk.bold(`[w${workerId}]`)} ` : '';

        return getWorkerColor(workerId)(`${workerTag}${line}`);
      }

      return getDatabaseMonitorColor(event)?.(line) ?? line;
    })
    .join('\n');
};

const tryColorMessage = (message: unknown): unknown => {
  if (!isString(message)) {
    return message;
  }

  try {
    return colorMessage(message);
  } catch {
    return message;
  }
};

// Wraps the shared console driver rather than Nest's Logger so that
// LoggerService perf logs (migration runner, entity builders) are colored too.
export const colorUpgradeLogs = (driver: LoggerDriver): (() => void) => {
  const originalMethods = COLORED_LOG_LEVELS.map(
    (level) => [level, driver[level]] as const,
  );

  for (const [level, originalMethod] of originalMethods) {
    driver[level] = (message: unknown, ...optionalParams: unknown[]) =>
      Reflect.apply(originalMethod, driver, [
        tryColorMessage(message),
        ...optionalParams,
      ]);
  }

  return () => {
    for (const [level, originalMethod] of originalMethods) {
      driver[level] = originalMethod;
    }
  };
};
