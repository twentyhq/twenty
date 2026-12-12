import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

type RecordDiff = Record<string, { before: unknown; after: unknown }>;

export const redactRecordEventSnapshots = async <
  TEvent extends ObjectRecordEvent,
>({
  events,
  redactRecords,
}: {
  events: TEvent[];
  redactRecords: (records: ObjectRecord[]) => Promise<void>;
}): Promise<TEvent[]> => {
  const redactedEvents = structuredClone(events);
  const records: ObjectRecord[] = [];
  const writeDiffsBack: (() => void)[] = [];
  const snapshotsWithoutId: Record<string, unknown>[] = [];

  for (const event of redactedEvents) {
    const properties = event.properties as Record<string, unknown>;

    for (const snapshotKey of ['before', 'after']) {
      const snapshot = properties[snapshotKey];

      if (!isPlainObject(snapshot)) {
        continue;
      }

      if (!('id' in snapshot)) {
        snapshot.id = event.recordId;
        snapshotsWithoutId.push(snapshot);
      }

      records.push(snapshot as ObjectRecord);
    }

    if (!isPlainObject(properties.diff)) {
      continue;
    }

    const diff = properties.diff as RecordDiff;
    const diffSides = (['before', 'after'] as const).map((side) => ({
      record: {
        id: event.recordId,
        ...Object.fromEntries(
          Object.entries(diff).map(([fieldName, change]) => [
            fieldName,
            change[side],
          ]),
        ),
      } as ObjectRecord,
    }));

    records.push(...diffSides.map(({ record }) => record));
    writeDiffsBack.push(() => {
      for (const fieldName of Object.keys(diff)) {
        diff[fieldName] = {
          before: diffSides[0].record[fieldName],
          after: diffSides[1].record[fieldName],
        };
      }
    });
  }

  if (records.length > 0) {
    await redactRecords(records);
  }

  writeDiffsBack.forEach((writeDiffBack) => writeDiffBack());
  snapshotsWithoutId.forEach((snapshot) => delete snapshot.id);

  return redactedEvents;
};
