import { type TriggerDatabaseEventSettings } from '@/triggers/types/TriggerSettings';

export const buildDefaultRecordEventTriggerSettings = ({
  objectMetadataId,
  action,
}: Pick<
  TriggerDatabaseEventSettings,
  'objectMetadataId' | 'action'
>): TriggerDatabaseEventSettings => ({
  __typename: 'TriggerDatabaseEventSettings',
  objectMetadataId,
  action,
  watchedFieldMetadataIds: null,
  batchMode: null,
  condition: null,
});
