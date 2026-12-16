import { AsyncLocalStorage } from 'async_hooks';

import chalk from 'chalk';
import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { UPGRADE_LOG_PREFIX } from 'src/engine/core-modules/upgrade/utils/format-upgrade-log.util';

const logBadgeStorage = new AsyncLocalStorage<string>();

// Badges only reach TTY streams, so skip chalk's TERM-based detection.
const terminalChalk = new chalk.Instance({ level: 1 });

const WORKER_BADGE_COLORS = [
  terminalChalk.black.bgCyan,
  terminalChalk.black.bgMagenta,
  terminalChalk.black.bgYellow,
  terminalChalk.black.bgGreen,
];

const DATABASE_MONITOR_BADGE = terminalChalk.white.bgBlue(' db ');

export const withWorkerLogBadge = <TResult>(
  workerId: number,
  callback: () => TResult,
): TResult => {
  const color =
    WORKER_BADGE_COLORS[(workerId - 1) % WORKER_BADGE_COLORS.length];

  return logBadgeStorage.run(color(` w${workerId} `), callback);
};

export const withDatabaseMonitorLogBadge = <TResult>(
  callback: () => TResult,
): TResult => logBadgeStorage.run(DATABASE_MONITOR_BADGE, callback);

const badgeLines = (text: string, badge: string): string =>
  text
    .split('\n')
    .map((line) =>
      line === '' || line.startsWith(UPGRADE_LOG_PREFIX)
        ? line
        : `${badge} ${line}`,
    )
    .join('\n');

const badgeStream = (stream: NodeJS.WriteStream): (() => void) => {
  const originalWrite = stream.write;

  stream.write = ((chunk: unknown, ...rest: unknown[]) => {
    const badge = logBadgeStorage.getStore();

    return Reflect.apply(originalWrite, stream, [
      isDefined(badge) && isString(chunk) ? badgeLines(chunk, badge) : chunk,
      ...rest,
    ]);
  }) as typeof stream.write;

  return () => {
    stream.write = originalWrite;
  };
};

// Patched at the stream because services such as the migration runner
// log through LoggerService, bypassing Nest's Logger.
export const badgeTerminalOutput = (
  streams: NodeJS.WriteStream[] = [process.stdout, process.stderr],
): (() => void) => {
  const restoreStreams = streams
    .filter((stream) => stream.isTTY)
    .map(badgeStream);

  return () => restoreStreams.forEach((restoreStream) => restoreStream());
};
