export type ApplicationRegistrationOperationAmountFormValues = {
  operation: string;
  label: string;
  // Empty while the application sends its own amount with each charge
  credits: string;
  // No published version declares the operation yet: its name is still the developer's to edit
  isPending: boolean;
};
