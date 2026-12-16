import { type ConsoleLogger } from '@nestjs/common';

import { stripVTControlCharacters } from 'util';

import {
  colorUpgradeLogs,
  withWorkerLogColor,
} from 'src/database/commands/command-runners/utils/color-upgrade-logs.util';
import { LoggerService } from 'src/engine/core-modules/logger/logger.service';
import { formatUpgradeLog } from 'src/engine/core-modules/upgrade/utils/format-upgrade-log.util';

const createDriver = () => {
  const loggedMessages: unknown[] = [];
  const record = (message: unknown) => {
    loggedMessages.push(message);
  };
  const driver = {
    log: record,
    warn: record,
    error: record,
    debug: record,
    verbose: record,
  } as unknown as ConsoleLogger;

  return { driver, loggedMessages };
};

const workspaceStartLog = (workerId: number) =>
  formatUpgradeLog({
    humanMessage: 'Upgrading workspace abc 1/2',
    event: 'workspace.start',
    logFields: { workerId, workspaceId: 'abc' },
  });

const databasePausedLog = formatUpgradeLog({
  humanMessage: 'Database under pressure (lockWaiters): pausing',
  event: 'database.paused',
  logFields: { pressure: 'lockWaiters' },
});

describe('colorUpgradeLogs', () => {
  it('tags and colors worker messages without changing their text', () => {
    const { driver, loggedMessages } = createDriver();
    const restore = colorUpgradeLogs(driver);

    withWorkerLogColor(1, () => driver.log(workspaceStartLog(1), 'Ctx'));
    withWorkerLogColor(2, () => driver.log(workspaceStartLog(2), 'Ctx'));
    restore();

    const [firstWorkerLines, secondWorkerLines] = loggedMessages.map(
      (message) => String(message).split('\n'),
    );

    expect(stripVTControlCharacters(firstWorkerLines.join('\n'))).toBe(
      `[w1] ${workspaceStartLog(1)}`,
    );
    expect(firstWorkerLines[0]).not.toBe(secondWorkerLines[0]);
    expect(firstWorkerLines[1]).toContain(' event=workspace.start ');
    expect(firstWorkerLines[1]).not.toContain(' workerId=1 ');
  });

  it('colors database monitor messages and leaves other messages as written', () => {
    const { driver, loggedMessages } = createDriver();
    const restore = colorUpgradeLogs(driver);
    const unrelatedLog = 'Upgrade summary: 2 workspace(s) succeeded';

    driver.warn(databasePausedLog, 'UpgradeDatabaseMonitorService');
    driver.log(unrelatedLog, 'UpgradeCommand');
    driver.error(workspaceStartLog(1), 'UpgradeCommand');
    restore();

    const [pausedLines, unrelatedLines, errorLines] = loggedMessages.map(
      (message) => String(message).split('\n'),
    );

    expect(stripVTControlCharacters(pausedLines.join('\n'))).toBe(
      databasePausedLog,
    );
    expect(pausedLines[0]).not.toBe(databasePausedLog.split('\n')[0]);
    expect(pausedLines[1]).not.toContain('pressure=lockWaiters');
    expect(unrelatedLines).toEqual([unrelatedLog]);
    expect(errorLines.join('\n')).toBe(workspaceStartLog(1));
  });

  it('colors workspaces held back by a pause like the pause itself', () => {
    const { driver, loggedMessages } = createDriver();
    const restore = colorUpgradeLogs(driver);
    const waitingLog = formatUpgradeLog({
      humanMessage: 'Workspace abc 2/2 waiting: database paused',
      event: 'workspace.waiting',
      logFields: { workspaceId: 'abc', index: 2, total: 2 },
    });

    driver.warn(databasePausedLog, 'UpgradeDatabaseMonitorService');
    driver.log(waitingLog, 'UpgradeDatabaseMonitorService');
    restore();

    const [pausedLine, waitingLine] = loggedMessages.map(
      (message) => String(message).split('\n')[0],
    );
    const getColorPrefix = (line: string) =>
      line.slice(0, line.indexOf(stripVTControlCharacters(line)));

    expect(stripVTControlCharacters(waitingLine)).toBe(
      waitingLog.split('\n')[0],
    );
    expect(getColorPrefix(waitingLine)).not.toBe('');
    expect(getColorPrefix(waitingLine)).toBe(getColorPrefix(pausedLine));
  });

  it('colors LoggerService perf logs emitted inside a worker', () => {
    const { driver, loggedMessages } = createDriver();
    const loggerService = new LoggerService(
      Object.assign(driver, { options: { logLevels: ['performance'] } }),
    );
    const restore = colorUpgradeLogs(driver);

    withWorkerLogColor(2, () =>
      loggerService.perf('Total execution', 'Runner'),
    );
    restore();

    expect(loggedMessages[0]).not.toBe('[w2] Total execution');
    expect(stripVTControlCharacters(String(loggedMessages[0]))).toBe(
      '[w2] Total execution',
    );
  });

  it('keeps a structured line with an out-of-range workerId readable', () => {
    const { driver, loggedMessages } = createDriver();
    const restore = colorUpgradeLogs(driver);

    driver.log(workspaceStartLog(0), 'Ctx');
    restore();

    expect(stripVTControlCharacters(String(loggedMessages[0]))).toBe(
      workspaceStartLog(0),
    );
  });

  it('stops coloring once restored', () => {
    const { driver, loggedMessages } = createDriver();

    colorUpgradeLogs(driver)();
    withWorkerLogColor(1, () => driver.log(workspaceStartLog(1), 'Ctx'));

    expect(loggedMessages).toEqual([workspaceStartLog(1)]);
  });
});
