import { gql } from '@apollo/client';

import { APPLICATION_REGISTRATION_FRAGMENT } from '@/settings/application-registrations/graphql/fragments/applicationRegistrationFragment';

export const CREATE_APPLICATION_REGISTRATION_BILLING_PRICE = gql`
  mutation CreateApplicationRegistrationBillingPrice(
    $input: CreateApplicationRegistrationBillingPriceInput!
  ) {
    createApplicationRegistrationBillingPrice(input: $input) {
      ...ApplicationRegistrationFragment
    }
  }
  ${APPLICATION_REGISTRATION_FRAGMENT}
`;
