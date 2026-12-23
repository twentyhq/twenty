import gql from 'graphql-tag';

import { type UpdateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/update-application-registration-billing-price.input';

export const updateApplicationRegistrationBillingPriceQueryFactory = ({
  input,
}: {
  input: UpdateApplicationRegistrationBillingPriceInput;
}) => ({
  query: gql`
    mutation UpdateApplicationRegistrationBillingPrice(
      $input: UpdateApplicationRegistrationBillingPriceInput!
    ) {
      updateApplicationRegistrationBillingPrice(input: $input) {
        id
        billingPrices {
          universalIdentifier
          label
          type
          billingPeriod
          amountCents
          currency
          per
          freeQuantity
          planOverrides {
            planKey
            amountCents
            freeQuantity
          }
        }
      }
    }
  `,
  variables: { input },
});
