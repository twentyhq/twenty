import {
  type RecordsPermissionAction,
  type RecordsPermissions,
} from 'twenty-shared/application';

// An action left out for an object follows the limit on all objects
export type OAuthClientRecordsLimit = RecordsPermissions & {
  objects: ({ objectUniversalIdentifier: string } & Partial<
    Record<RecordsPermissionAction, boolean | null>
  >)[];
};
