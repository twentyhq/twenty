import { gql } from '@apollo/client';

import { APPLICATION_BILLING_OPERATION_AMOUNT_FRAGMENT } from '@/settings/application-registrations/graphql/fragments/applicationBillingOperationAmountFragment';
import { APPLICATION_REGISTRATION_FRAGMENT } from '@/settings/application-registrations/graphql/fragments/applicationRegistrationFragment';

export const UPDATE_APPLICATION_REGISTRATION_BILLING = gql`
  mutation UpdateApplicationRegistrationBilling(
    $input: UpdateApplicationRegistrationBillingInput!
  ) {
    updateApplicationRegistrationBilling(input: $input) {
      ...ApplicationRegistrationFragment
      billingOperationAmounts {
        ...ApplicationBillingOperationAmountFragment
      }
    }
  }
  ${APPLICATION_REGISTRATION_FRAGMENT}
  ${APPLICATION_BILLING_OPERATION_AMOUNT_FRAGMENT}
`;
