import gql from 'graphql-tag';

import { type DeleteApplicationRegistrationBillingPriceInput } from 'src/engine/core-modules/application/application-registration/dtos/delete-application-registration-billing-price.input';

export const deleteApplicationRegistrationBillingPriceQueryFactory = ({
  input,
}: {
  input: DeleteApplicationRegistrationBillingPriceInput;
}) => ({
  query: gql`
    mutation DeleteApplicationRegistrationBillingPrice(
      $input: DeleteApplicationRegistrationBillingPriceInput!
    ) {
      deleteApplicationRegistrationBillingPrice(input: $input) {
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
