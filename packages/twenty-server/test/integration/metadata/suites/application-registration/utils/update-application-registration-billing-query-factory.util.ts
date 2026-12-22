import gql from 'graphql-tag';

import { type UpdateApplicationRegistrationBillingInput } from 'src/engine/core-modules/application/application-registration/dtos/update-application-registration-billing.input';

export const updateApplicationRegistrationBillingQueryFactory = ({
  input,
}: {
  input: UpdateApplicationRegistrationBillingInput;
}) => ({
  query: gql`
    mutation UpdateApplicationRegistrationBilling(
      $input: UpdateApplicationRegistrationBillingInput!
    ) {
      updateApplicationRegistrationBilling(input: $input) {
        id
        billingPrices {
          universalIdentifier
          label
          type
          billingPeriod
          amountCents
          currency
          per
        }
        billingOperationAmounts {
          operation
          label
          creditsPerUnitMicro
          isPending
        }
      }
    }
  `,
  variables: { input },
});
