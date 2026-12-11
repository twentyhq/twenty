export type CreditOneTimeTopUpPaymentAction = {
  creditAmount: number;
  hostedInvoiceUrl: string;
  initialWorkspaceCreditsExtraGranted: number | undefined;
};
