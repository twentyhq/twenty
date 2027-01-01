import { createContext } from 'react';

export type PlansBillingPeriod = 'monthly' | 'yearly';
export type PlansHostingMode = 'cloud' | 'selfHost';

export type PricingStateValue = {
  billing: PlansBillingPeriod;
  setBilling: (billing: PlansBillingPeriod) => void;
  hosting: PlansHostingMode;
  setHosting: (hosting: PlansHostingMode) => void;
};

export const PricingStateContext = createContext<PricingStateValue | null>(
  null,
);
