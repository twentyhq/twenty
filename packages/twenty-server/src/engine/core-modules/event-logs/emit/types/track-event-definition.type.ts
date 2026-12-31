import { type StandardEventMetadataDefinition } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';

type LogOnlyEventDefinition = Pick<
  StandardEventMetadataDefinition,
  'logName' | 'schema'
>;

export type TrackEventDefinition = LogOnlyEventDefinition &
  Partial<StandardEventMetadataDefinition>;
