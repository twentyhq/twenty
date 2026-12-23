import gql from 'graphql-tag';

import { type CreateApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/create-application-registration-billing-price.input';

export const createApplicationRegistrationBillingPriceQueryFactory = ({
  input,
}: {
  input: CreateApplicationRegistrationBillingPriceInput;
}) => ({
  query: gql`
    mutation CreateApplicationRegistrationBillingPrice(
      $input: CreateApplicationRegistrationBillingPriceInput!
    ) {
      createApplicationRegistrationBillingPrice(input: $input) {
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
