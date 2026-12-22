/* @license Enterprise */

export type PlanApplicationPrice = {
  // Monthly amount billed on this plan instead of the one the workspace accepted
  amountCents?: number;
  includedPerWorkspaceMember?: number;
  includedPerWorkspace?: number;
  isFullyIncluded?: boolean;
};

export type PlanApplicationBilling = {
  prices: Record<string, PlanApplicationPrice>;
};
