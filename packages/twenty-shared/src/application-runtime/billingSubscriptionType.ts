export type BillingSubscription = {
  planKey: string | null;
  isTrialing: boolean;
  seats: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
};
