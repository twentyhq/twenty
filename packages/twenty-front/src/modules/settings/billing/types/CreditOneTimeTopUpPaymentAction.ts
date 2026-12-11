export type CreditOneTimeTopUpPaymentAction = {
  creditAmount: number;
  hostedInvoiceUrl: string;
  initialWorkspaceCreditsTotalGranted: number | undefined;
};
