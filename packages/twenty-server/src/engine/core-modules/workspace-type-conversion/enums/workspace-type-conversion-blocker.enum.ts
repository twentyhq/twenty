import { registerEnumType } from '@nestjs/graphql';

export enum WorkspaceTypeConversionBlocker {
  SUBSCRIPTION_MISSING = 'SUBSCRIPTION_MISSING',
  PENDING_SUBSCRIPTION_CHANGE = 'PENDING_SUBSCRIPTION_CHANGE',
  MEMBER_WITHOUT_ADMIN_ROLE = 'MEMBER_WITHOUT_ADMIN_ROLE',
  CONNECTED_ACCOUNT = 'CONNECTED_ACCOUNT',
  ACTIVE_WORKFLOW = 'ACTIVE_WORKFLOW',
  PAYMENT_METHOD_MISSING = 'PAYMENT_METHOD_MISSING',
}

registerEnumType(WorkspaceTypeConversionBlocker, {
  name: 'WorkspaceTypeConversionBlocker',
});
