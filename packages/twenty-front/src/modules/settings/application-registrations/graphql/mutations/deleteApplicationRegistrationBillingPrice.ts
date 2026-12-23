import { gql } from '@apollo/client';

import { APPLICATION_REGISTRATION_FRAGMENT } from '@/settings/application-registrations/graphql/fragments/applicationRegistrationFragment';

export const DELETE_APPLICATION_REGISTRATION_BILLING_PRICE = gql`
  mutation DeleteApplicationRegistrationBillingPrice(
    $input: DeleteApplicationRegistrationBillingPriceInput!
  ) {
    deleteApplicationRegistrationBillingPrice(input: $input) {
      ...ApplicationRegistrationFragment
    }
  }
  ${APPLICATION_REGISTRATION_FRAGMENT}
`;
