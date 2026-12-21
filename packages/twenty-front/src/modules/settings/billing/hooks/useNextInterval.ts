import { useSplitPhaseItemsInPrices } from '@/settings/billing/hooks/useSplitPhaseItemsInPrices';

export const useNextInterval = () => {
  const { splitPhaseItemsInPrices } = useSplitPhaseItemsInPrices();

  const nextInterval = splitPhaseItemsInPrices.nextBasePrice?.recurringInterval;

  return { nextInterval };
};
