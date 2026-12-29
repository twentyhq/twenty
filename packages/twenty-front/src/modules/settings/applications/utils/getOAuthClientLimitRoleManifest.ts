import {
  buildRecordsPermissions,
  type RoleManifest,
} from 'twenty-shared/application';

import { type OAuthClientRecordsLimitFieldsFragment } from '~/generated-metadata/graphql';

// Without a limit, the client does whatever its member can
export const getOAuthClientLimitRoleManifest = ({
  applicationId,
  recordsLimit,
}: {
  applicationId: string;
  recordsLimit: OAuthClientRecordsLimitFieldsFragment | null | undefined;
}): RoleManifest => ({
  universalIdentifier: applicationId,
  label: '',
  recordsPermissions: {
    ...buildRecordsPermissions((action) => recordsLimit?.[action] ?? true),
    objects: (recordsLimit?.objects ?? []).map((object) => ({
      objectUniversalIdentifier: object.objectUniversalIdentifier,
      canReadAllRecords: object.canReadAllRecords ?? undefined,
      canCreateAllRecords: object.canCreateAllRecords ?? undefined,
      canUpdateAllRecords: object.canUpdateAllRecords ?? undefined,
      canSoftDeleteAllRecords: object.canSoftDeleteAllRecords ?? undefined,
      canDestroyAllRecords: object.canDestroyAllRecords ?? undefined,
    })),
  },
});
