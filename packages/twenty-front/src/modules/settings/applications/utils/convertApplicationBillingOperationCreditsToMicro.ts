import { INTERNAL_CREDITS_PER_DISPLAY_CREDIT } from 'twenty-shared/constants';

export const convertApplicationBillingOperationCreditsToMicro = (
  credits: string,
): number => Math.round(Number(credits) * INTERNAL_CREDITS_PER_DISPLAY_CREDIT);
