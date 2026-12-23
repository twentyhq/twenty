import { useQuery } from '@apollo/client/react';
import { BillingPlanApplicationPricesDocument } from '~/generated-metadata/graphql';

export const useBillingPlanApplicationPrices = () => {
  const { data } = useQuery(BillingPlanApplicationPricesDocument);

  return {
    planApplicationPrices: data?.billingPlanApplicationPrices ?? [],
  };
};
