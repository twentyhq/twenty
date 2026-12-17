/* @license Enterprise */

export type SubscriptionPlan = {
  planKey: string | null;
  isTrialing: boolean;
  seats: number;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
};
