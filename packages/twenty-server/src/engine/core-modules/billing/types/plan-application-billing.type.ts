/* @license Enterprise */

export type PlanApplicationPrice = {
  includedPerWorkspaceMember?: number;
  includedPerWorkspace?: number;
  isFullyIncluded?: boolean;
};

export type PlanApplicationBilling = {
  prices: Record<string, PlanApplicationPrice>;
};
