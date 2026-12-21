import { gql } from '@apollo/client';

export const RESEND_EMAIL_VERIFICATION_TOKEN = gql`
  mutation ResendEmailVerificationToken(
    $email: String!
    $origin: String!
    $affiliatePartnerName: String
    $billingCheckoutSession: String
  ) {
    resendEmailVerificationToken(
      email: $email
      origin: $origin
      affiliatePartnerName: $affiliatePartnerName
      billingCheckoutSession: $billingCheckoutSession
    ) {
      success
    }
  }
`;
