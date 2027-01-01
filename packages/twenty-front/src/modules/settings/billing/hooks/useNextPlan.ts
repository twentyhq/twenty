import { usePlanByPriceId } from '@/settings/billing/hooks/usePlanByPriceId';
import { useSplitPhaseItemsInPrices } from '@/settings/billing/hooks/useSplitPhaseItemsInPrices';

export const useNextPlan = () => {
  const { splitPhaseItemsInPrices } = useSplitPhaseItemsInPrices();
  const { getPlanByPriceId } = usePlanByPriceId();

  const nextPlan = splitPhaseItemsInPrices.nextBasePrice
    ? getPlanByPriceId(splitPhaseItemsInPrices.nextBasePrice.stripePriceId)
    : undefined;

  return {
    nextPlan,
  };
};
