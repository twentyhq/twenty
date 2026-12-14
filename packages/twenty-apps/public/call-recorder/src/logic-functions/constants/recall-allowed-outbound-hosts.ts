import { RECALL_REGIONS } from 'src/logic-functions/constants/recall-regions';

export const RECALL_ALLOWED_OUTBOUND_HOSTS = RECALL_REGIONS.flatMap(
  ({ value, mediaBucketHostname }) => [
    `${value}.recall.ai`,
    mediaBucketHostname,
  ],
);
