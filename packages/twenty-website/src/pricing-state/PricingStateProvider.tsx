'use client';

import { useMemo, useState, type ReactNode } from 'react';

import {
  PricingStateContext,
  type PlansBillingPeriod,
  type PlansHostingMode,
} from './pricing-state-context';

export function PricingStateProvider({ children }: { children: ReactNode }) {
  const [billing, setBilling] = useState<PlansBillingPeriod>('yearly');
  const [hosting, setHosting] = useState<PlansHostingMode>('cloud');
  const value = useMemo(
    () => ({ billing, setBilling, hosting, setHosting }),
    [billing, hosting],
  );

  return (
    <PricingStateContext.Provider value={value}>
      {children}
    </PricingStateContext.Provider>
  );
}
