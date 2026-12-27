import { type UnipileRateLimit } from 'src/unipile/types/unipile-rate-limit.type';

export type InstagramAttachmentDownloadBudget = {
  isUsedUp: () => Promise<boolean>;
  recordRateLimit: (rateLimit: UnipileRateLimit) => Promise<void>;
};
