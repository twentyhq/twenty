import { type TriggerRecordEvent } from '@/triggers/types/TriggerRecordEvent';

export const buildRecordEventTriggerSamplePayload = ({
  recordEvent: { object, action, updatedFields },
  isBatched,
}: {
  recordEvent: TriggerRecordEvent;
  isBatched: boolean;
}): object => {
  const properties = {
    after: {},
    before: action === 'created' ? null : {},
    updatedFields,
  };

  return {
    name: `${object}.${action}`,
    objectMetadata: { nameSingular: object },
    ...(isBatched ? { events: [{ properties }] } : { properties }),
  };
};
