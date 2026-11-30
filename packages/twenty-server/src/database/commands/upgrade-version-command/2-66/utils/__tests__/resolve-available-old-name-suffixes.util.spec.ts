import { resolveAvailableOldNameSuffixes } from 'src/database/commands/upgrade-version-command/2-66/utils/resolve-available-old-name-suffixes.util';

const TAKEN_NAMES = new Set(['inboxThreadOld', 'inboxThreadsOld2']);

const isNameSuffixTaken = (nameSuffix: string) =>
  [`inboxThread${nameSuffix}`, `inboxThreads${nameSuffix}`].some(
    (candidateName) => TAKEN_NAMES.has(candidateName),
  );

describe('resolveAvailableOldNameSuffixes', () => {
  it('uses the Old suffix when it is available', () => {
    expect(
      resolveAvailableOldNameSuffixes({ isNameSuffixTaken: () => false }),
    ).toEqual({ nameSuffix: 'Old', labelSuffix: ' (Old)' });
  });

  it('numbers the suffix until it is available', () => {
    expect(resolveAvailableOldNameSuffixes({ isNameSuffixTaken })).toEqual({
      nameSuffix: 'Old3',
      labelSuffix: ' (Old) 3',
    });
  });
});
