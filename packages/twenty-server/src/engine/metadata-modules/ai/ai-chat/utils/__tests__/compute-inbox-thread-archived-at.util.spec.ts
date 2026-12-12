import { computeInboxThreadArchivedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/compute-inbox-thread-archived-at.util';

const WRITTEN_AT = new Date('2026-12-08T12:00:00.000Z');

it.each([
  { snoozedUntil: null, expected: WRITTEN_AT },
  { snoozedUntil: new Date('2026-12-08T13:00:00.000Z'), expected: WRITTEN_AT },
  { snoozedUntil: WRITTEN_AT, expected: null },
  { snoozedUntil: new Date('2026-12-08T11:00:00.000Z'), expected: null },
])(
  'archives at $expected when snoozed until $snoozedUntil',
  ({ snoozedUntil, expected }) => {
    expect(
      computeInboxThreadArchivedAt({ snoozedUntil, writtenAt: WRITTEN_AT }),
    ).toEqual(expected);
  },
);
