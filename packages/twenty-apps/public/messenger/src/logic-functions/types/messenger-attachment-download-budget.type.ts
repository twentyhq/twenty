import { type UnipileRateLimit } from 'src/unipile/types/unipile-rate-limit.type';

export type MessengerAttachmentDownloadBudget = {
  isUsedUp: () => Promise<boolean>;
  recordRateLimit: (rateLimit: UnipileRateLimit) => Promise<void>;
};
