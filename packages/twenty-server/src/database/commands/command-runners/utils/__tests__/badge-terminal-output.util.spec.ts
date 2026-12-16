import {
  badgeTerminalOutput,
  withDatabaseMonitorLogBadge,
  withWorkerLogBadge,
} from 'src/database/commands/command-runners/utils/badge-terminal-output.util';
import { formatUpgradeLog } from 'src/engine/core-modules/upgrade/utils/format-upgrade-log.util';

const createStream = ({ isTTY }: { isTTY: boolean }) => {
  const writtenChunks: string[] = [];

  const stream = {
    isTTY,
    write: (chunk: string) => {
      writtenChunks.push(chunk);

      return true;
    },
  } as unknown as NodeJS.WriteStream;

  return { stream, writtenChunks };
};

const upgradeLogLine = `${formatUpgradeLog({
  humanMessage: 'Upgrading workspace abc 1/2',
  event: 'workspace.start',
  logFields: { workerId: 2 },
})}\n`;

describe('badgeTerminalOutput', () => {
  it('badges lines written by a worker and leaves [upgrade] lines unchanged', async () => {
    const { stream, writtenChunks } = createStream({ isTTY: true });
    const restore = badgeTerminalOutput([stream]);

    await withWorkerLogBadge(2, async () => {
      stream.write(upgradeLogLine);
    });
    restore();

    const [humanLine, structuredLine, trailingLine] =
      writtenChunks[0].split('\n');

    expect(humanLine).toContain(' w2 ');
    expect(humanLine.endsWith(' Upgrading workspace abc 1/2')).toBe(true);
    expect(structuredLine).toBe('[upgrade] event=workspace.start workerId=2');
    expect(trailingLine).toBe('');
  });

  it('gives database monitor lines a badge distinct from every worker', () => {
    const { stream, writtenChunks } = createStream({ isTTY: true });
    const restore = badgeTerminalOutput([stream]);
    const workerIds = [1, 2, 3, 4];

    withDatabaseMonitorLogBadge(() => stream.write('sample\n'));
    workerIds.forEach((workerId) =>
      withWorkerLogBadge(workerId, () => stream.write('sample\n')),
    );
    restore();

    const badges = writtenChunks.map((chunk) => chunk.split(' sample')[0]);

    expect(badges[0]).toContain(' db ');
    expect(new Set(badges).size).toBe(1 + workerIds.length);
  });

  it('leaves writes outside a badge context unchanged', () => {
    const { stream, writtenChunks } = createStream({ isTTY: true });
    const restore = badgeTerminalOutput([stream]);

    stream.write(upgradeLogLine);
    restore();

    expect(writtenChunks).toEqual([upgradeLogLine]);
  });

  it('leaves non-TTY streams unchanged', async () => {
    const { stream, writtenChunks } = createStream({ isTTY: false });
    const restore = badgeTerminalOutput([stream]);

    await withWorkerLogBadge(1, async () => {
      stream.write(upgradeLogLine);
    });
    restore();

    expect(writtenChunks).toEqual([upgradeLogLine]);
  });

  it('stops badging once restored', async () => {
    const { stream, writtenChunks } = createStream({ isTTY: true });

    badgeTerminalOutput([stream])();

    await withWorkerLogBadge(1, async () => {
      stream.write(upgradeLogLine);
    });

    expect(writtenChunks).toEqual([upgradeLogLine]);
  });
});
