import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { isPlainObject } from 'twenty-shared/utils';

import { maskRecordFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-record-fields.util';

// Event batches are shared between readers, so the event is copied rather than changed in place
export const maskEventFields = <TEvent extends ObjectRecordEvent>({
  event,
  maskedValueByFieldName,
}: {
  event: TEvent;
  maskedValueByFieldName: Record<string, unknown>;
}): TEvent => {
  const { properties } = event;

  const maskSnapshot = (snapshot: unknown) =>
    isPlainObject(snapshot)
      ? maskRecordFields({ record: snapshot, maskedValueByFieldName })
      : undefined;

  const maskDiff = (diff: unknown) =>
    isPlainObject(diff)
      ? maskRecordFields({
          record: diff,
          maskedValueByFieldName: Object.fromEntries(
            Object.entries(maskedValueByFieldName).map(
              ([fieldName, maskedValue]) => [
                fieldName,
                { before: maskedValue, after: maskedValue },
              ],
            ),
          ),
        })
      : undefined;

  return {
    ...event,
    properties: {
      ...properties,
      ...('before' in properties && {
        before: maskSnapshot(properties.before),
      }),
      ...('after' in properties && { after: maskSnapshot(properties.after) }),
      ...('diff' in properties && { diff: maskDiff(properties.diff) }),
    },
  };
};
