import { type LegacyObjectPermissionManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

export const INBOX_OBJECT_PERMISSIONS: LegacyObjectPermissionManifest[] = [
  STANDARD_OBJECTS.inboxThread.universalIdentifier,
  STANDARD_OBJECTS.inboxThreadTarget.universalIdentifier,
].map((objectUniversalIdentifier) => ({
  objectUniversalIdentifier,
  canReadObjectRecords: true,
  canUpdateObjectRecords: true,
  canSoftDeleteObjectRecords: true,
}));
