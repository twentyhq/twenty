import { registerEnumType } from '@nestjs/graphql';

export enum ApplicationBillingOperationAmountStatus {
  DECLARED = 'DECLARED',
  // Set ahead for an operation no published version declares yet
  PENDING = 'PENDING',
  // Dropped by the latest version, still declared by workspaces installed on an earlier one
  RETIRED = 'RETIRED',
}

registerEnumType(ApplicationBillingOperationAmountStatus, {
  name: 'ApplicationBillingOperationAmountStatus',
});
