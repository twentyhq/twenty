import { type ObjectRecordsPermissions } from 'twenty-shared/types';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isNonEmptyArray,
} from 'twenty-shared/utils';

export const canReadAiChatThreads = ({
  hasAiChatAccess,
  readableFields,
  objectRecordsPermissions,
}: {
  hasAiChatAccess: boolean;
  readableFields: unknown[];
  objectRecordsPermissions: ObjectRecordsPermissions;
}) =>
  hasAiChatAccess &&
  isNonEmptyArray(readableFields) &&
  canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions,
    operationType: 'read',
  });
