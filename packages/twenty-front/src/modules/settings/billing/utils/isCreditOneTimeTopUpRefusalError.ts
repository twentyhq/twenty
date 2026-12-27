import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';

const CREDIT_ONE_TIME_TOP_UP_REFUSAL_ERROR_CODES = [
  'BILLING_CREDIT_AMOUNT_INVALID',
  'BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED',
  'BILLING_UPGRADE_INVOICE_PAYMENT_FAILED',
];

export const isCreditOneTimeTopUpRefusalError = (error: unknown): boolean =>
  CREDIT_ONE_TIME_TOP_UP_REFUSAL_ERROR_CODES.some((errorCode) =>
    isGraphqlErrorOfType(error, errorCode),
  );
