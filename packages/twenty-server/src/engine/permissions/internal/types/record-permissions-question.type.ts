import { type ObjectRecordsOperationType } from 'twenty-shared/types';

import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';

export type ObjectQuestion = {
  principals: PermissionsPrincipalsWithRolesContext | undefined;
  objectMetadataId: string;
};

export type ObjectOperationQuestion = ObjectQuestion & {
  operationType: ObjectRecordsOperationType;
};

export type RecordOperationQuestion = {
  principals: PermissionsPrincipalsWithRolesContext;
  objectMetadataId: string;
  operationType: ObjectRecordsOperationType;
};

export type RecordsOperationQuestion = ObjectOperationQuestion & {
  recordIds: string[];
  transactionScope?: RecordPermissionTransactionScope;
};
