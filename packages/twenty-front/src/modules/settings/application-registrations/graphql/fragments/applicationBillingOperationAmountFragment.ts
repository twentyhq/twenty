import { gql } from '@apollo/client';

export const APPLICATION_BILLING_OPERATION_AMOUNT_FRAGMENT = gql`
  fragment ApplicationBillingOperationAmountFragment on ApplicationBillingOperationAmount {
    operation
    label
    creditsPerUnitMicro
    isPending
  }
`;
