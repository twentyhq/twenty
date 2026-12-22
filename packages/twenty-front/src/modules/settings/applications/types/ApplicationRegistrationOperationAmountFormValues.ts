export type ApplicationRegistrationOperationAmountFormValues = {
  operation: string;
  label: string;
  // Empty while the application sends its own amount with each charge
  credits: string;
};
