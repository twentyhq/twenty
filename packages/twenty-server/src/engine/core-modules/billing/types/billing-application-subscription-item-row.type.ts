export type BillingApplicationSubscriptionItemRow = {
  workspaceId: string;
  status: string;
  priceUniversalIdentifier: string | null;
  productName: string;
  // numeric columns: the driver returns them as strings
  quantity: string | number | null;
  unitAmount: string | number | null;
  interval: string | null;
};
