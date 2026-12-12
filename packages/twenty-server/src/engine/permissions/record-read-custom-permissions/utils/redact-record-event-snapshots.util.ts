import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

const DIFF_SIDES = ['before', 'after'] as const;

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
  const writeBacks: (() => void)[] = [];

  for (const { recordId, properties } of redactedEvents) {
    for (const snapshot of [
      'before' in properties ? properties.before : undefined,
      'after' in properties ? properties.after : undefined,
    ]) {
      if (!isPlainObject(snapshot)) {
        continue;
      }

      const record: ObjectRecord = { ...snapshot, id: recordId };

      records.push(record);
      writeBacks.push(() => {
        for (const fieldName of Object.keys(snapshot)) {
          if (fieldName !== 'id') {
            snapshot[fieldName] = record[fieldName];
          }
        }
      });
    }

    const diff = 'diff' in properties ? properties.diff : undefined;

    if (!isPlainObject(diff)) {
      continue;
    }

    const diffEntries = Object.entries(diff);
    const diffRecords = DIFF_SIDES.map((side): ObjectRecord => ({
      ...Object.fromEntries(
        diffEntries.map(([fieldName, change]) => [
          fieldName,
          isPlainObject(change) ? change[side] : undefined,
        ]),
      ),
      id: recordId,
    }));

    records.push(...diffRecords);
    writeBacks.push(() => {
      for (const [fieldName] of diffEntries) {
        diff[fieldName] = {
          before: diffRecords[0][fieldName],
          after: diffRecords[1][fieldName],
        };
      }
    });
  }

  if (records.length > 0) {
    await redactRecords(records);
  }

  writeBacks.forEach((writeBack) => writeBack());

  return redactedEvents;
};
