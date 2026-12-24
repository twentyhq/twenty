import { type FIREFLIES_CALL_RECORDING_FIELDS } from 'src/logic-functions/constants/fireflies-call-recording-fields.constant';

export type FirefliesSyncableField =
  (typeof FIREFLIES_CALL_RECORDING_FIELDS)[number];
