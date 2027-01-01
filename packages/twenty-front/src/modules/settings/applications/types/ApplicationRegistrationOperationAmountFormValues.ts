import { type ApplicationBillingOperationAmountStatus } from '~/generated-metadata/graphql';

export type ApplicationRegistrationOperationAmountFormValues = {
  operation: string;
  label: string;
  // Empty while the application sends its own amount with each charge
  credits: string;
  // Only a declared operation has a fixed name: the others are the developer's to rename or remove
  status: ApplicationBillingOperationAmountStatus;
};
