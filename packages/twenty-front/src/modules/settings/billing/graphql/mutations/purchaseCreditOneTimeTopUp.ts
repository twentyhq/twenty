import { gql } from '@apollo/client';

export const PURCHASE_CREDIT_ONE_TIME_TOP_UP = gql`
  mutation PurchaseCreditOneTimeTopUp(
    $creditAmount: Int!
    $idempotencyKey: UUID!
  ) {
    purchaseCreditOneTimeTopUp(
      creditAmount: $creditAmount
      idempotencyKey: $idempotencyKey
    ) {
      status
      hostedInvoiceUrl
    }
  }
`;
